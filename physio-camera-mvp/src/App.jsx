import React, { useCallback, useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import {
  Activity, Camera, CheckCircle2, ChevronDown, CircleHelp, Clock3,
  Dumbbell, Expand, Gauge, Info, Mic, Pause, Play, RotateCcw,
  ShieldCheck, Target, Video, Wifi, XCircle
} from "lucide-react";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm";
const LANDMARK = { LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12, LEFT_ELBOW: 13, RIGHT_ELBOW: 14, LEFT_WRIST: 15, RIGHT_WRIST: 16, LEFT_HIP: 23, RIGHT_HIP: 24 };

function angleAtShoulder(shoulder, elbow, hip) {
  if (!shoulder || !elbow || !hip) return null;
  const a = { x: hip.x - shoulder.x, y: hip.y - shoulder.y };
  const b = { x: elbow.x - shoulder.x, y: elbow.y - shoulder.y };
  const magA = Math.hypot(a.x, a.y), magB = Math.hypot(b.x, b.y);
  if (!magA || !magB) return null;
  const dot = (a.x * b.x + a.y * b.y) / (magA * magB);
  return Math.round(Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI);
}

function pointVisible(p) {
  return p && (p.visibility == null || p.visibility > 0.45);
}

function getShoulderAngle(landmarks) {
  const l = LANDMARK;
  const left = [landmarks[l.LEFT_SHOULDER], landmarks[l.LEFT_ELBOW], landmarks[l.LEFT_HIP]];
  const right = [landmarks[l.RIGHT_SHOULDER], landmarks[l.RIGHT_ELBOW], landmarks[l.RIGHT_HIP]];
  const leftOk = left.every(pointVisible), rightOk = right.every(pointVisible);
  if (leftOk && rightOk) {
    // Use the arm with the larger lift angle to make side raises easier to demo.
    const la = angleAtShoulder(...left), ra = angleAtShoulder(...right);
    return la >= ra ? { angle: la, side: "Left" } : { angle: ra, side: "Right" };
  }
  if (leftOk) return { angle: angleAtShoulder(...left), side: "Left" };
  if (rightOk) return { angle: angleAtShoulder(...right), side: "Right" };
  return null;
}

function formatTime(total) {
  const m = Math.floor(total / 60).toString().padStart(2, "0");
  const s = (total % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const repPhaseRef = useRef("down");
  const angleHistoryRef = useRef([]);
  const sessionStartRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Camera not connected");
  const [error, setError] = useState("");
  const [exercise, setExercise] = useState("shoulder");
  const [angle, setAngle] = useState(null);
  const [side, setSide] = useState("—");
  const [reps, setReps] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [feedback, setFeedback] = useState({ type: "neutral", title: "Ready when you are", detail: "Connect the camera and stand where your upper body is visible." });
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [speechEnabled, setSpeechEnabled] = useState(false);

  const thresholds = exercise === "shoulder" ? { low: 35, target: 65 } : { low: 35, target: 65 };

  useEffect(() => {
    if (!cameraOn || paused) return;
    const timer = window.setInterval(() => {
      if (sessionStartRef.current) setElapsed(Math.floor((Date.now() - sessionStartRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [cameraOn, paused]);

  const speak = useCallback((text) => {
    if (!speechEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }, [speechEnabled]);

  const setMovementFeedback = useCallback((next) => {
    setFeedback((old) => {
      if (old.title !== next.title) speak(next.title);
      return next;
    });
  }, [speak]);

  const drawPose = useCallback((ctx, landmarks, width, height) => {
    const connections = [
      [11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],
      [11,23],[12,24],[23,25],[25,27],[24,26],[26,28]
    ];
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#56e0b2";
    ctx.fillStyle = "#f5fbff";
    connections.forEach(([a,b]) => {
      const p = landmarks[a], q = landmarks[b];
      if (pointVisible(p) && pointVisible(q)) {
        ctx.beginPath();
        ctx.moveTo(p.x * width, p.y * height);
        ctx.lineTo(q.x * width, q.y * height);
        ctx.stroke();
      }
    });
    landmarks.forEach((p, index) => {
      if (index > 32 || !pointVisible(p)) return;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, index >= 11 && index <= 28 ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }, []);

  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !canvas || !landmarker) return;
    const ctx = canvas.getContext("2d");
    if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      try {
        const result = landmarker.detectForVideo(video, performance.now());
        if (result.landmarks?.length) {
          const landmarks = result.landmarks[0];
          drawPose(ctx, landmarks, canvas.width, canvas.height);
          setLandmarkCount(landmarks.filter(pointVisible).length);
          const measurement = getShoulderAngle(landmarks);
          if (measurement && measurement.angle != null) {
            angleHistoryRef.current.push(measurement.angle);
            if (angleHistoryRef.current.length > 5) angleHistoryRef.current.shift();
            const smoothed = Math.round(angleHistoryRef.current.reduce((a,b)=>a+b,0) / angleHistoryRef.current.length);
            setAngle(smoothed);
            setSide(measurement.side);

            if (smoothed >= thresholds.target && repPhaseRef.current === "down") {
              repPhaseRef.current = "up";
              setMovementFeedback({ type: "good", title: "Target reached", detail: "Good lift. Lower your arm slowly to complete the repetition." });
            } else if (smoothed <= thresholds.low && repPhaseRef.current === "up") {
              repPhaseRef.current = "down";
              setReps((n) => n + 1);
              setMovementFeedback({ type: "good", title: "Repetition completed", detail: "Controlled return detected. Get ready for the next repetition." });
            } else if (smoothed > thresholds.low && smoothed < thresholds.target) {
              setMovementFeedback({ type: "active", title: "Keep raising", detail: `Continue toward the configured target of ${thresholds.target}°. Move slowly and stay comfortable.` });
            } else if (smoothed <= thresholds.low) {
              setMovementFeedback({ type: "neutral", title: "Starting position", detail: "Raise your arm sideways in a controlled movement." });
            }
          } else {
            setMovementFeedback({ type: "warning", title: "Adjust your position", detail: "Keep your shoulder, elbow and hip visible to the camera." });
          }
        } else {
          setLandmarkCount(0);
          setMovementFeedback({ type: "warning", title: "Person not detected", detail: "Move back slightly and make sure your upper body is visible." });
        }
      } catch (e) {
        // Ignore transient frame errors; the next frame will retry.
      }
    }
    rafRef.current = requestAnimationFrame(processFrame);
  }, [drawPose, setMovementFeedback, thresholds.low, thresholds.target]);

  useEffect(() => {
    if (cameraOn && !paused) rafRef.current = requestAnimationFrame(processFrame);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [cameraOn, paused, processFrame]);

  const startCamera = async () => {
    setError("");
    setLoading(true);
    setStatus("Loading pose model…");
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      } catch {
        // Retry without ideal constraints for less capable cameras.
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraOn(true);
      setPaused(false);
      setStatus("Camera connected");
      sessionStartRef.current = Date.now() - elapsed * 1000;
      setMovementFeedback({ type: "neutral", title: "Camera ready", detail: "Stand comfortably and begin a slow shoulder abduction movement." });
    } catch (e) {
      setStatus("Camera unavailable");
      setError(e?.name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser settings and try again."
        : "Could not start the camera or load the pose model. Check your internet connection, camera permissions, and try again.");
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    setCameraOn(false);
    setPaused(false);
    setStatus("Camera not connected");
    setAngle(null);
    setSide("—");
    setLandmarkCount(0);
    setMovementFeedback({ type: "neutral", title: "Session stopped", detail: "Your repetition count remains on screen. Reset to start a new session." });
  };

  const togglePause = () => {
    if (!cameraOn) return;
    if (!paused) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setPaused(true);
      setStatus("Monitoring paused");
      window.speechSynthesis?.cancel();
    } else {
      sessionStartRef.current = Date.now() - elapsed * 1000;
      setPaused(false);
      setStatus("Camera connected");
    }
  };

  const resetSession = () => {
    setReps(0); setElapsed(0); setAngle(null); setSide("—");
    repPhaseRef.current = "down"; angleHistoryRef.current = [];
    sessionStartRef.current = cameraOn && !paused ? Date.now() : null;
    setMovementFeedback({ type: "neutral", title: "Session reset", detail: "Start from a comfortable position and move slowly." });
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    landmarkerRef.current?.close();
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Activity size={22}/></div><div><strong>Flexaura</strong><span>REHAB MONITOR</span></div></div>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active"><Gauge size={18}/> Live monitoring <span className="nav-dot"/></button>
        <button className="nav-item" onClick={() => document.getElementById("exercise-select")?.focus()}><Dumbbell size={18}/> Exercise setup</button>
        <button className="nav-item" onClick={() => document.getElementById("session-summary")?.scrollIntoView({behavior:"smooth"})}><Activity size={18}/> Session summary</button>
        <div className="sidebar-bottom">
          <div className="device-card"><div className="device-icon"><Wifi size={18}/></div><div><strong>Hardware link</strong><span>Not connected yet</span></div><span className="status-dot gray"/></div>
          <div className="prototype-note"><Info size={15}/><span>Software prototype<br/>Sensor integration comes next.</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><div className="eyebrow">PHYSIOTHERAPY / MONITORING</div><h1>Movement session</h1><p>Real-time posture tracking and movement feedback</p></div>
          <div className="topbar-right"><div className={`connection-pill ${cameraOn ? "connected" : ""}`}><span className="status-dot"/> {status}</div><div className="avatar">PT</div></div>
        </header>

        <div className="content-grid">
          <section className="left-column">
            <div className="section-heading"><div><h2>Live camera</h2><p>Keep your upper body visible in the frame</p></div><span className={`live-tag ${cameraOn && !paused ? "is-live" : ""}`}><span/> {cameraOn && !paused ? "LIVE" : paused ? "PAUSED" : "STANDBY"}</span></div>
            <div className="camera-card">
              <div className="camera-stage">
                <video ref={videoRef} className="camera-video" muted playsInline style={{ transform: "scaleX(-1)", display: cameraOn ? "block" : "none" }}/>
                <canvas ref={canvasRef} className="pose-canvas" style={{ transform: "scaleX(-1)", display: cameraOn ? "block" : "none" }}/>
                {!cameraOn && <div className="camera-placeholder"><div className="camera-orb"><Video size={30}/></div><h3>Your camera preview appears here</h3><p>Use a well-lit space and keep your shoulders, elbows and hips visible.</p><div className="permission-note"><ShieldCheck size={16}/> Camera runs in your browser</div></div>}
                {cameraOn && <div className="camera-overlay-top"><span><span className="record-dot"/> {paused ? "Monitoring paused" : "Pose tracking active"}</span><span className="frame-label">BODY LANDMARKS: {landmarkCount}/33</span></div>}
                {cameraOn && angle != null && <div className="angle-chip"><span>SHOULDER ANGLE</span><strong>{angle}°</strong><small>{side} arm</small></div>}
                <div className="camera-corner corner-tl"/><div className="camera-corner corner-tr"/><div className="camera-corner corner-bl"/><div className="camera-corner corner-br"/>
              </div>
              <div className="camera-controls">
                {!cameraOn ? <button className="primary-button" onClick={startCamera} disabled={loading}><Camera size={17}/>{loading ? "Starting camera…" : "Start camera"}</button> :
                  <><button className="primary-button" onClick={togglePause}>{paused ? <Play size={17}/> : <Pause size={17}/>} {paused ? "Resume" : "Pause"}</button><button className="secondary-button" onClick={stopCamera}><XCircle size={17}/> Stop session</button></>}
                <button className="icon-button" title="Reset session" onClick={resetSession}><RotateCcw size={17}/></button>
                <label className="speech-toggle"><input type="checkbox" checked={speechEnabled} onChange={e=>setSpeechEnabled(e.target.checked)}/><Mic size={16}/> Voice feedback</label>
              </div>
              {error && <div className="error-banner"><CircleHelp size={17}/><span>{error}</span></div>}
            </div>

            <div className="section-heading exercise-heading"><div><h2>Exercise configuration</h2><p>Choose the movement you want to monitor</p></div></div>
            <div className="exercise-card">
              <div className="exercise-icon"><Dumbbell size={22}/></div>
              <div className="exercise-info"><label htmlFor="exercise-select">CURRENT EXERCISE</label><select id="exercise-select" value={exercise} onChange={e=>setExercise(e.target.value)}><option value="shoulder">Shoulder abduction (side raise)</option></select><p>Raise your arm sideways, then lower it slowly to the starting position.</p></div>
              <div className="target-box"><span><Target size={15}/> TARGET</span><strong>{thresholds.target}°</strong><small>Prototype setting</small></div>
            </div>
            <div className="disclaimer"><Info size={16}/><span>This is a prototype for software development, not a medical device. Angle thresholds are demonstration settings and must be reviewed by a qualified physiotherapist before clinical use.</span></div>
          </section>

          <section className="right-column">
            <div className="section-heading"><div><h2>Session metrics</h2><p>Updates while pose tracking is active</p></div></div>
            <div className="metric-grid">
              <div className="metric-card"><div className="metric-top"><span>REPETITIONS</span><div className="metric-icon mint"><CheckCircle2 size={17}/></div></div><strong>{reps.toString().padStart(2,"0")}</strong><small>Completed cycles</small><div className="metric-line"><span style={{width:`${Math.min(reps*10,100)}%`}}/></div></div>
              <div className="metric-card"><div className="metric-top"><span>SESSION TIME</span><div className="metric-icon blue"><Clock3 size={17}/></div></div><strong>{formatTime(elapsed)}</strong><small>Elapsed duration</small><div className="metric-subtle">MM : SS</div></div>
              <div className="metric-card"><div className="metric-top"><span>LIVE ANGLE</span><div className="metric-icon purple"><Target size={17}/></div></div><strong>{angle == null ? "—" : `${angle}°`}</strong><small>{angle == null ? "Awaiting pose" : `${side} shoulder estimate`}</small><div className="metric-subtle">Target {thresholds.target}°</div></div>
              <div className="metric-card"><div className="metric-top"><span>POSE TRACKING</span><div className="metric-icon orange"><Activity size={17}/></div></div><strong>{landmarkCount ? `${Math.round(landmarkCount/33*100)}%` : "—"}</strong><small>Visible landmarks</small><div className="metric-subtle">{landmarkCount ? "Person detected" : "Awaiting person"}</div></div>
            </div>

            <div className={`feedback-card feedback-${feedback.type}`}>
              <div className="feedback-heading"><div className="feedback-symbol">{feedback.type === "good" ? <CheckCircle2 size={20}/> : feedback.type === "warning" ? <CircleHelp size={20}/> : <Activity size={20}/>}</div><div><span>LIVE COACH</span><h3>{feedback.title}</h3></div></div>
              <p>{feedback.detail}</p>
              <div className="feedback-foot"><span className="feedback-indicator"/> Feedback is based on camera-estimated pose</div>
            </div>

            <div className="how-card">
              <div className="how-title"><div><h3>How to perform</h3><p>Shoulder abduction · demo guidance</p></div><div className="small-icon"><Dumbbell size={17}/></div></div>
              <div className="step-list">
                <div className="instruction-step"><span>01</span><div><strong>Start comfortably</strong><p>Stand or sit upright with your arm relaxed at your side.</p></div></div>
                <div className="instruction-step"><span>02</span><div><strong>Raise slowly</strong><p>Lift your arm sideways toward the configured target range.</p></div></div>
                <div className="instruction-step"><span>03</span><div><strong>Return with control</strong><p>Lower your arm to the starting position to complete one cycle.</p></div></div>
              </div>
            </div>

            <div className="summary-card" id="session-summary">
              <div className="summary-title"><h3>Session summary</h3><span className="summary-badge">CURRENT</span></div>
              <div className="summary-row"><span>Exercise</span><strong>Shoulder abduction</strong></div>
              <div className="summary-row"><span>Completed repetitions</span><strong>{reps}</strong></div>
              <div className="summary-row"><span>Duration</span><strong>{formatTime(elapsed)}</strong></div>
              <div className="summary-row"><span>Sensor integration</span><strong className="not-connected">Pending</strong></div>
            </div>
          </section>
        </div>
        <footer className="footer"><span>FLEXAURA · SOFTWARE PROTOTYPE</span><span><ShieldCheck size={14}/> Camera processing runs locally in this browser; pose-model assets load from the internet.</span></footer>
      </main>
    </div>
  );
}

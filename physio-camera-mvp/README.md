# Flexaura — Physiotherapy Camera MVP

A React + Vite prototype for camera-based pose tracking and basic shoulder-abduction repetition counting.

## Requirements

- Node.js 18 or newer (Node.js 20 LTS recommended)
- A modern browser (Chrome or Edge recommended)
- Webcam
- Internet connection for npm packages and the MediaPipe pose model on first run

## Run locally

1. Extract the ZIP.
2. Open a terminal in the extracted `physio-camera-mvp` folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite, usually `http://localhost:5173`.
6. Click **Start camera** and allow camera access.

Camera access is normally permitted on `localhost`. If deploying, use HTTPS.

## Current prototype features

- React dashboard UI
- Browser webcam access
- MediaPipe Pose Landmarker
- Pose skeleton overlay
- Shoulder-angle estimate based on shoulder, elbow and hip landmarks
- Basic shoulder-abduction repetition counter
- Feedback messages and optional browser speech synthesis
- Session timer and reset/pause/stop controls
- Responsive layout

## Important limitations

- This is a development prototype, not a medical device and not clinically validated.
- The target angle and movement thresholds are demonstration settings. A qualified physiotherapist should review exercise definitions and safe ranges before use with patients.
- The simple angle estimator and rep counter can be inaccurate due to camera position, occlusion, body orientation, clothing, lighting and pose-estimation errors.
- The first version monitors camera pose only. It does not yet connect to the ESP32, EMG sensor, MPU6050, OLED, LEDs or buzzer.
- Model/WASM assets are downloaded from external URLs, so the first start needs internet access.
- For clinical-quality feedback, add calibration, angle filtering, per-exercise rules, safety checks and validation with qualified professionals.

## Next development steps

1. Test camera tracking and angle estimates in different lighting and camera positions.
2. Add configurable exercise rules and calibration.
3. Add synthetic EMG and MPU6050 signal playback.
4. Define a versioned ESP32-to-web data message format and implement WebSocket communication.
5. Add user/session persistence and progress reports.

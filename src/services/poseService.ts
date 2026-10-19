import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { NormalizedLandmark } from '../types/vision';

const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const WASM_CDN_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';

export interface PoseServiceStatus {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
}

export class PoseService {
  private landmarker: PoseLandmarker | null = null;
  private isLoading = false;
  private initError: string | null = null;

  public async initialize(): Promise<void> {
    if (this.landmarker) return;
    if (this.isLoading) {
      // Wait for existing initialization promise
      return new Promise((resolve, reject) => {
        const interval = setInterval(() => {
          if (this.landmarker) {
            clearInterval(interval);
            resolve();
          } else if (this.initError) {
            clearInterval(interval);
            reject(new Error(this.initError || 'Initialization failed'));
          }
        }, 100);
      });
    }

    this.isLoading = true;
    this.initError = null;

    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL);

      this.landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch (primaryErr: any) {
      console.warn('GPU delegate initialization failed, falling back to CPU delegate:', primaryErr);
      try {
        // Fallback to CPU delegate if WebGL/GPU is unavailable
        const vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL);
        this.landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_ASSET_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch (fallbackErr: any) {
        const errorMsg: string =
          fallbackErr?.message ||
          'Failed to load MediaPipe Pose Landmarker WebAssembly assets.';
        this.initError = errorMsg;
        throw new Error(errorMsg);
      }
    } finally {
      this.isLoading = false;
    }
  }

  public detectForVideo(
    videoElement: HTMLVideoElement,
    timestampMs: number
  ): NormalizedLandmark[] | null {
    if (!this.landmarker) return null;
    if (videoElement.readyState < 2) return null;

    try {
      const result = this.landmarker.detectForVideo(videoElement, timestampMs);
      if (result.landmarks && result.landmarks.length > 0) {
        return result.landmarks[0] as NormalizedLandmark[];
      }
      return [];
    } catch (err) {
      console.error('Frame inference error:', err);
      return null;
    }
  }

  public getStatus(): PoseServiceStatus {
    return {
      isInitialized: !!this.landmarker,
      isLoading: this.isLoading,
      error: this.initError,
    };
  }

  public close(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // ignore
      }
      this.landmarker = null;
    }
    this.isLoading = false;
    this.initError = null;
  }
}

export const poseService = new PoseService();

export type CameraErrorCode =
  | 'PERMISSION_DENIED'
  | 'NOT_FOUND'
  | 'UNSUPPORTED'
  | 'DISCONNECTED'
  | 'IN_USE'
  | 'INITIALIZATION_FAILED';

export interface CameraError {
  code: CameraErrorCode;
  message: string;
  technicalDetails?: string;
}

export class CameraService {
  private activeStream: MediaStream | null = null;
  private onDisconnectCallback: (() => void) | null = null;

  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
    );
  }

  public async startCamera(options?: {
    width?: number;
    height?: number;
    facingMode?: 'user' | 'environment';
    onDisconnect?: () => void;
  }): Promise<{ stream: MediaStream; videoTrack: MediaStreamTrack }> {
    if (!this.isSupported()) {
      throw {
        code: 'UNSUPPORTED',
        message: 'WebRTC camera access is not supported in this browser.',
      } as CameraError;
    }

    // Stop existing stream if active
    this.stopCamera();

    const idealWidth = options?.width || 1280;
    const idealHeight = options?.height || 720;
    const facingMode = options?.facingMode || 'user';
    this.onDisconnectCallback = options?.onDisconnect || null;

    try {
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: {
          width: { ideal: idealWidth },
          height: { ideal: idealHeight },
          facingMode: { ideal: facingMode },
          frameRate: { ideal: 30, max: 60 },
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.activeStream = stream;

      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        throw {
          code: 'INITIALIZATION_FAILED',
          message: 'No video track found in the acquired media stream.',
        } as CameraError;
      }

      // Handle track endings (e.g. webcam unplugged)
      videoTrack.onended = () => {
        this.stopCamera();
        if (this.onDisconnectCallback) {
          this.onDisconnectCallback();
        }
      };

      return { stream, videoTrack };
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        throw {
          code: 'PERMISSION_DENIED',
          message: 'Webcam access was denied. Please allow camera permissions in browser settings.',
          technicalDetails: err.message,
        } as CameraError;
      }

      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        throw {
          code: 'NOT_FOUND',
          message: 'No physical camera device was detected on this computer.',
          technicalDetails: err.message,
        } as CameraError;
      }

      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        throw {
          code: 'IN_USE',
          message: 'Webcam is currently in use by another application or tab.',
          technicalDetails: err.message,
        } as CameraError;
      }

      throw {
        code: 'INITIALIZATION_FAILED',
        message: err.message || 'Failed to initialize video stream.',
        technicalDetails: err.name,
      } as CameraError;
    }
  }

  public stopCamera(): void {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      this.activeStream = null;
    }
  }

  public getActiveStream(): MediaStream | null {
    return this.activeStream;
  }
}

export const cameraService = new CameraService();

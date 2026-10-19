export type FormStrictness = 'STRICT' | 'STANDARD' | 'LENIENT';
export type CameraResolution = '720p' | '1080p' | '480p';
export type AngleUnit = 'DEGREES' | 'RADIANS';

export interface AppSettings {
  theme: 'dark' | 'light';
  angleUnit: AngleUnit;
  audioFeedbackEnabled: boolean;
  audioRepDing: boolean;
  audioViolationBuzz: boolean;
  voiceCoachEnabled: boolean;
  voiceCoachVolume: number;
  voiceCoachRate: number;
  formStrictness: FormStrictness;
  strictnessToleranceDegrees: number;
  cameraResolution: CameraResolution;
  mirrorCameraFeed: boolean;
  showSkeletonOverlay: boolean;
  autoLogSessions: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  angleUnit: 'DEGREES',
  audioFeedbackEnabled: true,
  audioRepDing: true,
  audioViolationBuzz: false,
  voiceCoachEnabled: true,
  voiceCoachVolume: 1.0,
  voiceCoachRate: 1.0,
  formStrictness: 'STANDARD',
  strictnessToleranceDegrees: 10,
  cameraResolution: '720p',
  mirrorCameraFeed: true,
  showSkeletonOverlay: true,
  autoLogSessions: true,
};

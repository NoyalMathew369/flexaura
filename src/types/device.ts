export type HardwareTransportType = 'WEB_SERIAL_USB' | 'BLE_BLUETOOTH';

export type DeviceConnectionStatus =
  | 'DISCONNECTED'
  | 'SCANNING'
  | 'CONNECTED'
  | 'STREAMING'
  | 'ERROR_UNSUPPORTED'
  | 'ERROR_CANCELLED'
  | 'ERROR_FAILED';

export interface BrowserCapabilityReport {
  hasWebSerial: boolean;
  hasWebBluetooth: boolean;
  hasGetUserMedia: boolean;
  isSecureContext: boolean;
}

export interface ESP32HardwareSpecs {
  microcontroller: string;
  clockSpeedMhz: number;
  emgSensor: {
    model: string;
    pin: string;
    samplingRateHz: number;
    description: string;
  };
  imuSensor: {
    model: string;
    interface: string;
    address: string;
    description: string;
  };
  display: {
    model: string;
    resolution: string;
    interface: string;
  };
  indicators: {
    ledGreenPin: string;
    ledRedPin: string;
    buzzerPin: string;
    userButtonPin: string;
  };
}

export interface TelemetryPacket {
  timestampMs: number;
  emgRawAdc: number;
  emgEnvelope: number; // 0.0 - 1.0
  accelX: number;
  accelY: number;
  accelZ: number;
  gyroX: number;
  gyroY: number;
  gyroZ: number;
}

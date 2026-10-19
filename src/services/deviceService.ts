import { BrowserCapabilityReport, ESP32HardwareSpecs } from '../types/device';

export const ESP32_DEFAULT_SPECS: ESP32HardwareSpecs = {
  microcontroller: 'ESP32-WROOM-32 (Dual-Core Tensilica Xtensa LX6)',
  clockSpeedMhz: 240,
  emgSensor: {
    model: 'MyoWare 2.0 / AD8221 Analog EMG Sensor',
    pin: 'GPIO 36 (ADC1_CH0)',
    samplingRateHz: 1000,
    description: 'Surface electromyography detecting muscular action potentials & envelope rectification.'
  },
  imuSensor: {
    model: 'MPU-6050 (6-DoF Gyroscope + Accelerometer)',
    interface: 'I2C (SDA: GPIO 21, SCL: GPIO 22)',
    address: '0x68',
    description: 'Tracks limb acceleration and angular rate for dynamic stability and tremor detection.'
  },
  display: {
    model: 'SSD1306 0.96" Monochrome OLED',
    resolution: '128x64 px',
    interface: 'I2C (Shared Bus)'
  },
  indicators: {
    ledGreenPin: 'GPIO 2 (Rep Compliance Indicator)',
    ledRedPin: 'GPIO 4 (Posture Deviation Alert)',
    buzzerPin: 'GPIO 15 (Auditory Feedback PWM)',
    userButtonPin: 'GPIO 0 (Boot/Calibration Action)'
  }
};

export const deviceService = {
  getCapabilities(): BrowserCapabilityReport {
    const hasWebSerial = typeof navigator !== 'undefined' && 'serial' in navigator;
    const hasWebBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
    const hasGetUserMedia = typeof navigator !== 'undefined' && 
      !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    const isSecureContext = typeof window !== 'undefined' && !!window.isSecureContext;

    return {
      hasWebSerial,
      hasWebBluetooth,
      hasGetUserMedia,
      isSecureContext
    };
  },

  async requestSerialPort(): Promise<{ success: boolean; portName?: string; error?: string }> {
    if (typeof navigator === 'undefined' || !('serial' in navigator)) {
      return {
        success: false,
        error: 'Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.'
      };
    }

    try {
      // Prompt user to select an ESP32 COM port
      const port = await (navigator as any).serial.requestPort();
      const info = port.getInfo ? port.getInfo() : {};
      const portDesc = info.usbVendorId 
        ? `USB Device (VID: 0x${info.usbVendorId.toString(16).padStart(4, '0')})`
        : 'Serial Port Connected';
      
      return { success: true, portName: portDesc };
    } catch (err: any) {
      if (err.name === 'NotFoundError') {
        return { success: false, error: 'No serial port was selected.' };
      }
      return { success: false, error: err.message || 'Failed to open serial port.' };
    }
  },

  async requestBluetoothDevice(): Promise<{ success: boolean; deviceName?: string; error?: string }> {
    if (typeof navigator === 'undefined' || !('bluetooth' in navigator)) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported in this browser or requires HTTPS / localhost.'
      };
    }

    try {
      // Scan for ESP32 BLE advertisement
      const device = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service']
      });

      return { success: true, deviceName: device.name || 'ESP32 BLE Device' };
    } catch (err: any) {
      if (err.name === 'NotFoundError') {
        return { success: false, error: 'Bluetooth scan cancelled by user.' };
      }
      return { success: false, error: err.message || 'Bluetooth connection failed.' };
    }
  }
};

import React, { useState } from 'react';
import {
  Cpu,
  Usb,
  Bluetooth,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Activity,
  Layers,
  Info
} from 'lucide-react';
import { deviceService, ESP32_DEFAULT_SPECS } from '../services/deviceService';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const DeviceConnectionsPage: React.FC = () => {
  const capabilities = deviceService.getCapabilities();
  const [serialStatus, setSerialStatus] = useState<string>('Standby (Not connected)');
  const [bluetoothStatus, setBluetoothStatus] = useState<string>('Standby (Not connected)');
  const [actionMessage, setActionMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [isScanningSerial, setIsScanningSerial] = useState(false);
  const [isScanningBt, setIsScanningBt] = useState(false);

  const handleScanSerial = async () => {
    setIsScanningSerial(true);
    setActionMessage(null);
    try {
      const res = await deviceService.requestSerialPort();
      if (res.success) {
        setSerialStatus(`Connected: ${res.portName}`);
        setActionMessage({ text: `Serial Port detected: ${res.portName}` });
      } else {
        setActionMessage({ text: res.error || 'Failed to connect via Web Serial.', isError: true });
      }
    } finally {
      setIsScanningSerial(false);
    }
  };

  const handleScanBluetooth = async () => {
    setIsScanningBt(true);
    setActionMessage(null);
    try {
      const res = await deviceService.requestBluetoothDevice();
      if (res.success) {
        setBluetoothStatus(`Connected: ${res.deviceName}`);
        setActionMessage({ text: `Bluetooth device paired: ${res.deviceName}` });
      } else {
        setActionMessage({ text: res.error || 'Failed to scan Bluetooth device.', isError: true });
      }
    } finally {
      setIsScanningBt(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Notice Callout */}
      <div className="p-3.5 rounded bg-navy-900 border border-navy-800 flex items-start gap-3">
        <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">Hardware Subsystem Integration</span>
            <Badge variant="warning" size="sm">Decoupled Module</Badge>
          </div>
          <p className="text-slate-300 leading-relaxed text-[11px]">
            Per product guidelines, optical computer vision tracking is the priority. Physical hardware integration is decoupled and strictly verified through standard Web Serial and Web Bluetooth APIs when external hardware is attached.
          </p>
        </div>
      </div>

      {actionMessage && (
        <div
          className={`p-3 rounded text-xs flex items-center justify-between gap-3 ${
            actionMessage.isError
              ? 'bg-rose-950/80 border border-rose-800 text-rose-300'
              : 'bg-emerald-950/80 border border-emerald-800 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.isError ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-[11px] underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Connectivity Hub Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Web Serial (USB) */}
        <Card
          title="ESP32 Web Serial (USB-UART)"
          subtitle="Direct high-baudrate hardware telemetry over USB connection"
          badge={
            capabilities.hasWebSerial ? (
              <Badge variant="success">API Available</Badge>
            ) : (
              <Badge variant="danger">API Unsupported</Badge>
            )
          }
          footer={
            <Button
              variant="primary"
              size="sm"
              isLoading={isScanningSerial}
              onClick={handleScanSerial}
              leftIcon={<Usb className="w-3.5 h-3.5" />}
            >
              Request Serial Port Connection
            </Button>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded bg-navy-950/80 border border-navy-800 font-mono">
              <span className="text-[10px] text-slate-400 font-sans block uppercase">Transport Status</span>
              <span className="text-slate-200 font-semibold">{serialStatus}</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Enables real-time 115200 baud streaming of analog EMG muscle action potentials and raw MPU6050 accelerometer/gyroscope packets.
            </p>
          </div>
        </Card>

        {/* Web Bluetooth (BLE) */}
        <Card
          title="ESP32 Web Bluetooth (BLE)"
          subtitle="Wireless GATT profile connection for untethered patient movement"
          badge={
            capabilities.hasWebBluetooth ? (
              <Badge variant="success">API Available</Badge>
            ) : (
              <Badge variant="warning">API Limited</Badge>
            )
          }
          footer={
            <Button
              variant="outline"
              size="sm"
              isLoading={isScanningBt}
              onClick={handleScanBluetooth}
              leftIcon={<Bluetooth className="w-3.5 h-3.5" />}
            >
              Scan for BLE Device
            </Button>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded bg-navy-950/80 border border-navy-800 font-mono">
              <span className="text-[10px] text-slate-400 font-sans block uppercase">Transport Status</span>
              <span className="text-slate-200 font-semibold">{bluetoothStatus}</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Connects to the Flexaura ESP32 BLE peripheral service to stream sensor telemetry without physical cable interference.
            </p>
          </div>
        </Card>
      </div>

      {/* Hardware Pinout & Architecture Specs */}
      <Card
        title="ESP32 Target Hardware Pinout & Sensor Specifications"
        subtitle="Canonical hardware integration blueprint"
        badge={<Badge variant="info">Architecture Spec</Badge>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Microcontroller */}
          <div className="p-3.5 rounded bg-navy-950/70 border border-navy-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-teal-400 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              <span>Microcontroller</span>
            </div>
            <div className="font-mono text-white text-xs">{ESP32_DEFAULT_SPECS.microcontroller}</div>
            <p className="text-slate-400 text-[11px]">Clock: {ESP32_DEFAULT_SPECS.clockSpeedMhz} MHz</p>
          </div>

          {/* EMG Sensor */}
          <div className="p-3.5 rounded bg-navy-950/70 border border-navy-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <Activity className="w-3.5 h-3.5" />
              <span>EMG Sensor</span>
            </div>
            <div className="font-mono text-white text-xs">{ESP32_DEFAULT_SPECS.emgSensor.model}</div>
            <p className="text-slate-400 text-[11px]">Pin: {ESP32_DEFAULT_SPECS.emgSensor.pin}</p>
            <p className="text-slate-400 text-[11px]">Rate: {ESP32_DEFAULT_SPECS.emgSensor.samplingRateHz} Hz</p>
          </div>

          {/* MPU-6050 IMU */}
          <div className="p-3.5 rounded bg-navy-950/70 border border-navy-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-cyan-400 font-semibold">
              <Sliders className="w-3.5 h-3.5" />
              <span>MPU6050 6-DoF</span>
            </div>
            <div className="font-mono text-white text-xs">{ESP32_DEFAULT_SPECS.imuSensor.model}</div>
            <p className="text-slate-400 text-[11px]">Interface: {ESP32_DEFAULT_SPECS.imuSensor.interface}</p>
            <p className="text-slate-400 text-[11px]">Address: {ESP32_DEFAULT_SPECS.imuSensor.address}</p>
          </div>

          {/* Display & Indicators */}
          <div className="p-3.5 rounded bg-navy-950/70 border border-navy-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <Layers className="w-3.5 h-3.5" />
              <span>Peripherals</span>
            </div>
            <div className="font-mono text-white text-xs">{ESP32_DEFAULT_SPECS.display.model}</div>
            <p className="text-slate-400 text-[11px]">{ESP32_DEFAULT_SPECS.indicators.ledGreenPin}</p>
            <p className="text-slate-400 text-[11px]">{ESP32_DEFAULT_SPECS.indicators.ledRedPin}</p>
            <p className="text-slate-400 text-[11px]">{ESP32_DEFAULT_SPECS.indicators.buzzerPin}</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

"""
MPU6050 to Physical Therapy Dataset Channel Mapping & Calibration Module
========================================================================

Defines explicit mathematical relationships, units, coordinate axes,
sensitivity scales, and calibration procedures between an InvenSense MPU6050
6-DOF IMU (accelerometer + gyroscope) and the wearable sensor recordings
in the Physical Therapy Exercises Dataset (Yurtman & Barshan 2014).

Hardware Specifications:
------------------------
- Target Wearable Sensor: InvenSense MPU6050 (3-axis Accel + 3-axis Gyro)
- Dataset Sensor: Xsens MTx Miniature Inertial Measurement Unit
- Accelerometer SI Units: meters per second squared (m/s^2)
- Gyroscope SI Units: radians per second (rad/s)
- Magnetometer: MPU6050 does NOT have an on-chip magnetometer. The pipeline
  defaults to the 6 primary IMU channels (acc_x, acc_y, acc_z, gyr_x, gyr_y, gyr_z)
  for direct MPU6050 drop-in compatibility.
"""

from typing import Dict, Tuple, Optional
import numpy as np


# Standard physical gravity constant (WGS-84 / ISO 80000-3)
STANDARD_GRAVITY: float = 9.80665

# MPU6050 Accelerometer Sensitivity Scale Factors (LSB / g)
# Register ACCEL_CONFIG (0x1C): bits [4:3] AFS_SEL
MPU6050_ACCEL_SENSITIVITY: Dict[str, float] = {
    "2g": 16384.0,   # AFS_SEL = 0 (+/- 2g)
    "4g": 8192.0,    # AFS_SEL = 1 (+/- 4g)
    "8g": 4096.0,    # AFS_SEL = 2 (+/- 8g)
    "16g": 2048.0,   # AFS_SEL = 3 (+/- 16g)
}

# MPU6050 Gyroscope Sensitivity Scale Factors (LSB / (deg/s))
# Register GYRO_CONFIG (0x1B): bits [4:3] FS_SEL
MPU6050_GYRO_SENSITIVITY: Dict[str, float] = {
    "250dps": 131.0,    # FS_SEL = 0 (+/- 250 deg/s)
    "500dps": 65.5,     # FS_SEL = 1 (+/- 500 deg/s)
    "1000dps": 32.8,    # FS_SEL = 2 (+/- 1000 deg/s)
    "2000dps": 16.4,    # FS_SEL = 3 (+/- 2000 deg/s)
}

# Dataset channel ordering (6-DOF IMU subset)
IMU_6DOF_CHANNELS = ["acc_x", "acc_y", "acc_z", "gyr_x", "gyr_y", "gyr_z"]

# Dataset channel ordering (9-DOF full set with external magnetometer)
IMU_9DOF_CHANNELS = ["acc_x", "acc_y", "acc_z", "gyr_x", "gyr_y", "gyr_z", "mag_x", "mag_y", "mag_z"]


class MPU6050Calibration:
    """
    Manages zero-motion calibration offsets and mounting orientation matrices
    for translating physical MPU6050 signals to dataset-compatible representations.
    """

    def __init__(
        self,
        accel_range: str = "4g",
        gyro_range: str = "1000dps",
        accel_offset: Optional[np.ndarray] = None,
        gyro_offset: Optional[np.ndarray] = None,
        rotation_matrix: Optional[np.ndarray] = None,
    ):
        """
        Args:
            accel_range: Full-scale range ('2g', '4g', '8g', '16g'). Default '4g' is recommended
                         because maximum physical therapy accelerations reach ~30 m/s^2 (~3.1g).
            gyro_range: Full-scale range ('250dps', '500dps', '1000dps', '2000dps').
                        Default '1000dps' accommodates rapid arm/limb movements (up to ~9.5 rad/s = 544 deg/s).
            accel_offset: [ox, oy, oz] in m/s^2 to subtract from converted acceleration.
            gyro_offset: [ox, oy, oz] in rad/s to subtract from converted angular velocity.
            rotation_matrix: 3x3 orientation alignment matrix for wearable strap mounting.
        """
        if accel_range not in MPU6050_ACCEL_SENSITIVITY:
            raise ValueError(f"Unknown accel_range: {accel_range}. Must be one of {list(MPU6050_ACCEL_SENSITIVITY.keys())}")
        if gyro_range not in MPU6050_GYRO_SENSITIVITY:
            raise ValueError(f"Unknown gyro_range: {gyro_range}. Must be one of {list(MPU6050_GYRO_SENSITIVITY.keys())}")

        self.accel_range = accel_range
        self.gyro_range = gyro_range
        self.accel_sensitivity = MPU6050_ACCEL_SENSITIVITY[accel_range]
        self.gyro_sensitivity = MPU6050_GYRO_SENSITIVITY[gyro_range]

        self.accel_offset = np.zeros(3, dtype=np.float64) if accel_offset is None else np.array(accel_offset, dtype=np.float64)
        self.gyro_offset = np.zeros(3, dtype=np.float64) if gyro_offset is None else np.array(gyro_offset, dtype=np.float64)
        self.rotation_matrix = np.eye(3, dtype=np.float64) if rotation_matrix is None else np.array(rotation_matrix, dtype=np.float64)

    def raw_accel_to_si(self, raw_ax: int, raw_ay: int, raw_az: int) -> np.ndarray:
        """
        Converts raw signed 16-bit accelerometer register values to SI units (m/s^2).
        Formula: a (m/s^2) = (raw / Sensitivity) * 9.80665 m/s^2
        """
        raw = np.array([raw_ax, raw_ay, raw_az], dtype=np.float64)
        acc_g = raw / self.accel_sensitivity
        acc_ms2 = acc_g * STANDARD_GRAVITY
        # Apply calibration offset and rotation
        calibrated = acc_ms2 - self.accel_offset
        aligned = self.rotation_matrix @ calibrated
        return aligned

    def raw_gyro_to_si(self, raw_gx: int, raw_gy: int, raw_gz: int) -> np.ndarray:
        """
        Converts raw signed 16-bit gyroscope register values to SI units (rad/s).
        Formula: omega (rad/s) = (raw / Sensitivity) * (pi / 180)
        """
        raw = np.array([raw_gx, raw_gy, raw_gz], dtype=np.float64)
        gyro_dps = raw / self.gyro_sensitivity
        gyro_rads = np.deg2rad(gyro_dps)
        # Apply zero-rate offset and rotation
        calibrated = gyro_rads - self.gyro_offset
        aligned = self.rotation_matrix @ calibrated
        return aligned

    def raw_packet_to_dataset_row(
        self,
        raw_packet: Dict[str, int],
        time_index: int = 1,
    ) -> Dict[str, float]:
        """
        Translates a single raw MPU6050 sensor frame dictionary into a dataset-compatible row.
        Expected keys: 'raw_ax', 'raw_ay', 'raw_az', 'raw_gx', 'raw_gy', 'raw_gz'
        """
        acc = self.raw_accel_to_si(
            raw_packet["raw_ax"],
            raw_packet["raw_ay"],
            raw_packet["raw_az"],
        )
        gyr = self.raw_gyro_to_si(
            raw_packet["raw_gx"],
            raw_packet["raw_gy"],
            raw_packet["raw_gz"],
        )
        return {
            "time index": time_index,
            "acc_x": float(acc[0]),
            "acc_y": float(acc[1]),
            "acc_z": float(acc[2]),
            "gyr_x": float(gyr[0]),
            "gyr_y": float(gyr[1]),
            "gyr_z": float(gyr[2]),
        }

    def si_to_raw_accel(self, acc_ms2: np.ndarray) -> np.ndarray:
        """
        Inverse mapping: Converts SI acceleration (m/s^2) back to synthetic MPU6050 raw 16-bit counts.
        """
        acc_g = acc_ms2 / STANDARD_GRAVITY
        raw = acc_g * self.accel_sensitivity
        return np.clip(np.round(raw), -32768, 32767).astype(np.int16)

    def si_to_raw_gyro(self, gyr_rads: np.ndarray) -> np.ndarray:
        """
        Inverse mapping: Converts SI angular velocity (rad/s) back to synthetic MPU6050 raw 16-bit counts.
        """
        gyro_dps = np.rad2deg(gyr_rads)
        raw = gyro_dps * self.gyro_sensitivity
        return np.clip(np.round(raw), -32768, 32767).astype(np.int16)


def get_esp32_configuration_guide() -> str:
    """Returns markdown documentation for configuring an ESP32 microcontroller with MPU6050."""
    return """
### ESP32 / Arduino MPU6050 Hardware Configuration for Flexaura Pipeline

1. **Sampling Frequency Register (SMPLRT_DIV)**:
   - Gyroscope Output Rate = 1 kHz (with DLPF enabled).
   - Target Dataset Rate = 25 Hz.
   - Divider formula: `Sample Rate = 1000 / (1 + SMPLRT_DIV)`
   - Set register `SMPLRT_DIV (0x19)` = **39** (`1000 / (1 + 39) = 25 Hz`, dt = 40 ms).

2. **Digital Low-Pass Filter (CONFIG, 0x1A)**:
   - Set DLPF_CFG = 2 or 3 (Bandwidth ~44 Hz or 21 Hz) to prevent high-frequency mechanical vibration alias.

3. **Full Scale Range Registers**:
   - Accelerometer: `ACCEL_CONFIG (0x1C)` set to `0x08` (+/- 4g range, 8192 LSB/g).
   - Gyroscope: `GYRO_CONFIG (0x1B)` set to `0x10` (+/- 1000 deg/s range, 32.8 LSB/(deg/s)).

4. **I2C Baud Rate**:
   - 400 kHz (Fast Mode) via `Wire.setClock(400000);`
"""


if __name__ == "__main__":
    print("Testing MPU6050 Calibration & Mapping Module...")
    cal = MPU6050Calibration(accel_range="4g", gyro_range="1000dps")

    # Test 1g Earth gravity along Z axis in +/- 4g mode (8192 counts = 1g)
    raw_packet = {
        "raw_ax": 0,
        "raw_ay": 0,
        "raw_az": 8192,
        "raw_gx": 0,
        "raw_gy": 0,
        "raw_gz": 0,
    }
    converted = cal.raw_packet_to_dataset_row(raw_packet)
    print(f"Raw 1g test -> acc_z = {converted['acc_z']:.4f} m/s^2 (Expected ~9.8067 m/s^2)")
    assert abs(converted["acc_z"] - 9.80665) < 1e-3, "Acceleration mapping discrepancy!"

    # Test 57.2958 deg/s (1 rad/s) along X axis in +/- 1000 dps mode (32.8 LSB/dps * 57.2958 ~= 1879 counts)
    raw_gx = int(round(32.8 * 57.2957795))
    raw_packet_gyro = {
        "raw_ax": 0,
        "raw_ay": 0,
        "raw_az": 0,
        "raw_gx": raw_gx,
        "raw_gy": 0,
        "raw_gz": 0,
    }
    converted_gyro = cal.raw_packet_to_dataset_row(raw_packet_gyro)
    print(f"Raw 1 rad/s test -> gyr_x = {converted_gyro['gyr_x']:.4f} rad/s (Expected ~1.0000 rad/s)")
    assert abs(converted_gyro["gyr_x"] - 1.0) < 0.01, "Gyroscope mapping discrepancy!"

    print("All MPU6050 mapping sanity checks passed successfully!")

"""
Time-Series Preprocessing & Feature Extraction Pipeline
========================================================

Validates recordings, handles missing values, prevents data leakage via
subject-level or recording-level partitioning *before* windowing, maps
MPU6050 IMU channels, and extracts engineered statistical/spectral features.

Usage:
    python ml/preprocess.py --data-dir "physical+therapy+exercises+dataset" --task exercise --test-subject s5
    python ml/preprocess.py --data-dir "physical+therapy+exercises+dataset" --task execution_type --test-subject s5
"""

import os
import sys
import argparse
import json
from pathlib import Path
from typing import Dict, List, Tuple, Any, Optional
import numpy as np
import pandas as pd

from mpu6050_mapping import IMU_6DOF_CHANNELS, IMU_9DOF_CHANNELS, STANDARD_GRAVITY


def extract_window_features(
    window: np.ndarray,
    channel_names: List[str],
    fs: float = 25.0,
) -> Tuple[np.ndarray, List[str]]:
    """
    Computes time-domain and frequency-domain features for a single multi-channel window.

    Args:
        window: 2D array of shape (window_size, num_channels)
        channel_names: List of channel name strings
        fs: Sampling frequency in Hz

    Returns:
        feature_vector: 1D array of extracted features
        feature_names: List of descriptive feature names
    """
    n_samples, n_channels = window.shape
    features: List[float] = []
    feature_names: List[str] = []

    # Also compute 3D Euclidean magnitude vectors
    # Check if accelerometer channels exist
    acc_indices = [i for i, name in enumerate(channel_names) if "acc_" in name]
    if len(acc_indices) == 3:
        acc_mag = np.linalg.norm(window[:, acc_indices], axis=1, keepdims=True)
        window = np.hstack([window, acc_mag])
        channel_names = list(channel_names) + ["acc_mag"]

    gyr_indices = [i for i, name in enumerate(channel_names) if "gyr_" in name]
    if len(gyr_indices) == 3:
        gyr_mag = np.linalg.norm(window[:, gyr_indices], axis=1, keepdims=True)
        window = np.hstack([window, gyr_mag])
        channel_names = list(channel_names) + ["gyr_mag"]

    for col_idx, col_name in enumerate(channel_names):
        sig = window[:, col_idx]

        # 1. Mean
        mu = float(np.mean(sig))
        features.append(mu)
        feature_names.append(f"{col_name}_mean")

        # 2. Standard deviation
        sigma = float(np.std(sig))
        features.append(sigma)
        feature_names.append(f"{col_name}_std")

        # 3. Minimum
        features.append(float(np.min(sig)))
        feature_names.append(f"{col_name}_min")

        # 4. Maximum
        features.append(float(np.max(sig)))
        feature_names.append(f"{col_name}_max")

        # 5. Peak-to-Peak (Range)
        ptp = float(np.ptp(sig))
        features.append(ptp)
        feature_names.append(f"{col_name}_ptp")

        # 6. Root Mean Square (RMS)
        rms = float(np.sqrt(np.mean(sig**2)))
        features.append(rms)
        feature_names.append(f"{col_name}_rms")

        # 7. Mean-Crossing Rate
        centered = sig - mu
        zero_crossings = np.where(np.diff(np.signbit(centered)))[0]
        mcr = float(len(zero_crossings) / max(1, n_samples - 1))
        features.append(mcr)
        feature_names.append(f"{col_name}_mcr")

        # 8. Signal Energy
        energy = float(np.sum(sig**2) / n_samples)
        features.append(energy)
        feature_names.append(f"{col_name}_energy")

        # 9. Interquartile Range (IQR)
        q75, q25 = np.percentile(sig, [75, 25])
        iqr = float(q75 - q25)
        features.append(iqr)
        feature_names.append(f"{col_name}_iqr")

        # 10. Frequency Domain: Dominant frequency and Spectral Energy via FFT
        # Subtract mean for FFT to eliminate DC component
        fft_vals = np.abs(np.fft.rfft(sig - mu))
        fft_freqs = np.fft.rfftfreq(n_samples, d=1.0 / fs)

        spec_energy = float(np.sum(fft_vals**2) / max(1, len(fft_vals)))
        features.append(spec_energy)
        feature_names.append(f"{col_name}_spec_energy")

        if len(fft_vals) > 1:
            dom_freq = float(fft_freqs[np.argmax(fft_vals[1:]) + 1])
        else:
            dom_freq = 0.0
        features.append(dom_freq)
        feature_names.append(f"{col_name}_dom_freq")

    return np.array(features, dtype=np.float32), feature_names


def load_and_validate_recording(
    file_path: Path,
    expected_channels: List[str],
) -> Optional[np.ndarray]:
    """
    Loads a single recording file, verifies headers, handles/interpolates missing values,
    and returns a clean numpy array.
    """
    if not file_path.exists():
        return None

    try:
        df = pd.read_csv(file_path, sep=";")
    except Exception as exc:
        print(f"Warning: Failed to parse {file_path}: {exc}")
        return None

    for ch in expected_channels:
        if ch not in df.columns:
            print(f"Warning: Missing required channel {ch} in {file_path}")
            return None

    # Handle missing values if any exist
    if df[expected_channels].isna().any().any():
        df[expected_channels] = df[expected_channels].interpolate(method="linear").bfill().ffill()

    return df[expected_channels].to_numpy(dtype=np.float32)


def generate_windows_for_recording(
    data: np.ndarray,
    window_size: int,
    step_size: int,
) -> List[np.ndarray]:
    """Slices a continuous recording into sliding windows."""
    n_samples = data.shape[0]
    if n_samples < window_size:
        return []

    windows = []
    start = 0
    while start + window_size <= n_samples:
        windows.append(data[start : start + window_size])
        start += step_size
    return windows


def preprocess_exercise_classification(
    data_dir: Path,
    unit: str = "u1",
    include_mag: bool = False,
    window_sec: float = 2.0,
    overlap: float = 0.5,
    test_subject: str = "s5",
    fs: float = 25.0,
) -> Dict[str, Any]:
    """
    Prepares dataset for 8-class Exercise Classification ('e1' through 'e8').
    Strictly partitions subjects before generating any overlapping windows.
    """
    channels = IMU_9DOF_CHANNELS if include_mag else IMU_6DOF_CHANNELS
    window_size = int(round(window_sec * fs))
    step_size = max(1, int(round(window_size * (1.0 - overlap))))

    subject_dirs = sorted([d for d in data_dir.iterdir() if d.is_dir() and d.name.startswith("s")])
    subjects = [d.name for d in subject_dirs]

    if test_subject not in subjects:
        raise ValueError(f"Test subject '{test_subject}' not found in dataset subjects: {subjects}")

    train_subjects = [s for s in subjects if s != test_subject]

    print(f"Dataset Preprocessing (Exercise Classification):")
    print(f"  Target Classes   : e1, e2, e3, e4, e5, e6, e7, e8 (8 classes)")
    print(f"  Sensor Unit      : {unit}")
    print(f"  IMU Channels ({len(channels)}): {', '.join(channels)}")
    print(f"  Window Size      : {window_size} samples ({window_sec} s @ {fs} Hz)")
    print(f"  Step Size        : {step_size} samples ({overlap * 100:.0f}% overlap)")
    print(f"  Train Subjects   : {', '.join(train_subjects)}")
    print(f"  Holdout Test Subj: {test_subject} (Zero data leakage)")

    train_X_list, train_y_list, train_groups_list = [], [], []
    test_X_list, test_y_list, test_groups_list = [], [], []
    cached_feature_names: Optional[List[str]] = None

    for s_dir in subject_dirs:
        subj_name = s_dir.name
        is_test = (subj_name == test_subject)

        exercise_dirs = sorted([d for d in s_dir.iterdir() if d.is_dir() and d.name.startswith("e")])
        for e_dir in exercise_dirs:
            exercise_label = e_dir.name

            # Check unit directory
            u_dir = e_dir / unit
            if not u_dir.exists():
                continue

            # Load both template_session.txt and test.txt
            for session_fname in ["template_session.txt", "test.txt"]:
                sess_path = u_dir / session_fname
                if not sess_path.exists():
                    continue

                sig_data = load_and_validate_recording(sess_path, channels)
                if sig_data is None:
                    continue

                # Generate windows strictly within this individual recording
                windows = generate_windows_for_recording(sig_data, window_size, step_size)
                for w in windows:
                    feat_vec, feat_names = extract_window_features(w, channels, fs=fs)
                    if cached_feature_names is None:
                        cached_feature_names = feat_names

                    if is_test:
                        test_X_list.append(feat_vec)
                        test_y_list.append(exercise_label)
                        test_groups_list.append(subj_name)
                    else:
                        train_X_list.append(feat_vec)
                        train_y_list.append(exercise_label)
                        train_groups_list.append(subj_name)

    train_X = np.array(train_X_list, dtype=np.float32)
    train_y = np.array(train_y_list)
    train_groups = np.array(train_groups_list)

    test_X = np.array(test_X_list, dtype=np.float32)
    test_y = np.array(test_y_list)
    test_groups = np.array(test_groups_list)

    print(f"Generated Preprocessed Matrices:")
    print(f"  Train Features : {train_X.shape} ({len(train_subjects)} subjects)")
    print(f"  Test Features  : {test_X.shape} (Subject {test_subject})")
    print(f"  Total Features : {len(cached_feature_names)}")

    return {
        "task": "exercise",
        "train_X": train_X,
        "train_y": train_y,
        "train_groups": train_groups,
        "test_X": test_X,
        "test_y": test_y,
        "test_groups": test_groups,
        "feature_names": cached_feature_names,
        "classes": sorted(list(np.unique(np.concatenate([train_y, test_y])))),
        "metadata": {
            "unit": unit,
            "window_sec": window_sec,
            "window_size": window_size,
            "overlap": overlap,
            "fs": fs,
            "channels": channels,
            "train_subjects": train_subjects,
            "test_subject": test_subject,
        },
    }


def preprocess_execution_type_classification(
    data_dir: Path,
    unit: str = "u1",
    include_mag: bool = False,
    window_sec: float = 1.5,
    overlap: float = 0.5,
    test_subject: str = "s5",
    fs: float = 25.0,
) -> Dict[str, Any]:
    """
    Prepares dataset for 3-class Execution Type Classification
    (1: Correct, 2: Fast, 3: Low-amplitude) using template_times.txt annotations.
    Strictly partitions subjects before generating any overlapping windows.
    """
    channels = IMU_9DOF_CHANNELS if include_mag else IMU_6DOF_CHANNELS
    window_size = int(round(window_sec * fs))
    step_size = max(1, int(round(window_size * (1.0 - overlap))))

    subject_dirs = sorted([d for d in data_dir.iterdir() if d.is_dir() and d.name.startswith("s")])
    subjects = [d.name for d in subject_dirs]

    if test_subject not in subjects:
        raise ValueError(f"Test subject '{test_subject}' not found in dataset subjects: {subjects}")

    train_subjects = [s for s in subjects if s != test_subject]
    type_labels_map = {1: "correct", 2: "fast", 3: "low_amplitude"}

    print(f"Dataset Preprocessing (Execution Quality Classification):")
    print(f"  Target Classes   : correct (1), fast (2), low_amplitude (3)")
    print(f"  Sensor Unit      : {unit}")
    print(f"  IMU Channels ({len(channels)}): {', '.join(channels)}")
    print(f"  Window Size      : {window_size} samples ({window_sec} s @ {fs} Hz)")
    print(f"  Step Size        : {step_size} samples ({overlap * 100:.0f}% overlap)")
    print(f"  Train Subjects   : {', '.join(train_subjects)}")
    print(f"  Holdout Test Subj: {test_subject}")

    train_X_list, train_y_list, train_groups_list = [], [], []
    test_X_list, test_y_list, test_groups_list = [], [], []
    cached_feature_names: Optional[List[str]] = None

    for s_dir in subject_dirs:
        subj_name = s_dir.name
        is_test = (subj_name == test_subject)

        exercise_dirs = sorted([d for d in s_dir.iterdir() if d.is_dir() and d.name.startswith("e")])
        for e_dir in exercise_dirs:
            tt_path = e_dir / "template_times.txt"
            sess_path = e_dir / unit / "template_session.txt"
            if not tt_path.exists() or not sess_path.exists():
                continue

            sig_data = load_and_validate_recording(sess_path, channels)
            if sig_data is None:
                continue

            df_tt = pd.read_csv(tt_path, sep=";")
            for _, row in df_tt.iterrows():
                etype = int(row["execution type"])
                label_name = type_labels_map.get(etype, f"type_{etype}")
                # Start and end sample indices (1-indexed in file)
                start_idx = max(0, int(np.floor(float(row["start"]))) - 1)
                end_idx = min(len(sig_data), int(np.ceil(float(row["end"]))))

                segment_data = sig_data[start_idx:end_idx]
                windows = generate_windows_for_recording(segment_data, window_size, step_size)
                for w in windows:
                    feat_vec, feat_names = extract_window_features(w, channels, fs=fs)
                    if cached_feature_names is None:
                        cached_feature_names = feat_names

                    if is_test:
                        test_X_list.append(feat_vec)
                        test_y_list.append(label_name)
                        test_groups_list.append(subj_name)
                    else:
                        train_X_list.append(feat_vec)
                        train_y_list.append(label_name)
                        train_groups_list.append(subj_name)

    train_X = np.array(train_X_list, dtype=np.float32)
    train_y = np.array(train_y_list)
    train_groups = np.array(train_groups_list)

    test_X = np.array(test_X_list, dtype=np.float32)
    test_y = np.array(test_y_list)
    test_groups = np.array(test_groups_list)

    print(f"Generated Preprocessed Matrices:")
    print(f"  Train Features : {train_X.shape} ({len(train_subjects)} subjects)")
    print(f"  Test Features  : {test_X.shape} (Subject {test_subject})")
    print(f"  Total Features : {len(cached_feature_names)}")

    return {
        "task": "execution_type",
        "train_X": train_X,
        "train_y": train_y,
        "train_groups": train_groups,
        "test_X": test_X,
        "test_y": test_y,
        "test_groups": test_groups,
        "feature_names": cached_feature_names,
        "classes": sorted(list(np.unique(np.concatenate([train_y, test_y])))),
        "metadata": {
            "unit": unit,
            "window_sec": window_sec,
            "window_size": window_size,
            "overlap": overlap,
            "fs": fs,
            "channels": channels,
            "train_subjects": train_subjects,
            "test_subject": test_subject,
        },
    }


def save_processed_dataset(result: Dict[str, Any], output_dir: Path) -> None:
    """Saves preprocessed arrays and metadata to disk."""
    output_dir.mkdir(parents=True, exist_ok=True)

    np.save(output_dir / "train_X.npy", result["train_X"])
    np.save(output_dir / "train_y.npy", result["train_y"])
    np.save(output_dir / "train_groups.npy", result["train_groups"])

    np.save(output_dir / "test_X.npy", result["test_X"])
    np.save(output_dir / "test_y.npy", result["test_y"])
    np.save(output_dir / "test_groups.npy", result["test_groups"])

    meta = {
        "task": result["task"],
        "classes": result["classes"],
        "num_features": len(result["feature_names"]),
        "feature_names": result["feature_names"],
        "train_samples": int(len(result["train_y"])),
        "test_samples": int(len(result["test_y"])),
        "metadata": result["metadata"],
    }
    with open(output_dir / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"Saved processed dataset to: {output_dir.resolve()}")


def main():
    parser = argparse.ArgumentParser(description="Preprocess Physical Therapy Exercises Dataset")
    parser.add_argument("--data-dir", type=str, default="physical+therapy+exercises+dataset")
    parser.add_argument("--output-dir", type=str, default="ml/data/processed")
    parser.add_argument("--task", type=str, choices=["exercise", "execution_type"], default="exercise")
    parser.add_argument("--unit", type=str, default="u1", help="Sensor unit: u1, u2, u3, u4, u5")
    parser.add_argument("--include-mag", action="store_true", help="Include magnetometer channels (9-DOF)")
    parser.add_argument("--window-sec", type=float, default=2.0, help="Sliding window duration in seconds")
    parser.add_argument("--overlap", type=float, default=0.5, help="Sliding window overlap fraction (0.0 - 0.9)")
    parser.add_argument("--test-subject", type=str, default="s5", help="Subject ID to hold out for testing")
    parser.add_argument("--sample-rate", type=float, default=25.0, help="Sampling frequency in Hz")

    args = parser.parse_args()
    data_dir = Path(args.data_dir)
    output_dir = Path(args.output_dir)

    if args.task == "exercise":
        res = preprocess_exercise_classification(
            data_dir=data_dir,
            unit=args.unit,
            include_mag=args.include_mag,
            window_sec=args.window_sec,
            overlap=args.overlap,
            test_subject=args.test_subject,
            fs=args.sample_rate,
        )
    else:
        # Default window 1.5s for quality execution sub-segments
        window_sec = args.window_sec if args.window_sec != 2.0 else 1.5
        res = preprocess_execution_type_classification(
            data_dir=data_dir,
            unit=args.unit,
            include_mag=args.include_mag,
            window_sec=window_sec,
            overlap=args.overlap,
            test_subject=args.test_subject,
            fs=args.sample_rate,
        )

    save_processed_dataset(res, output_dir)


if __name__ == "__main__":
    main()

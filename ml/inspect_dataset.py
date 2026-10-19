"""
Dataset Inspection Script for Physical Therapy Exercises Dataset (Yurtman & Barshan, 2014)
========================================================================================

Inspects the raw directory structure, recording counts, column headers,
exercise labels, execution types, subject IDs, sensor units, missing values,
and statistical distributions of sensor channels.

Usage:
    python ml/inspect_dataset.py --data-dir "physical+therapy+exercises+dataset"
"""

import os
import sys
import argparse
import json
from pathlib import Path
from typing import Dict, List, Any
import numpy as np
import pandas as pd


def inspect_dataset(data_dir: Path) -> Dict[str, Any]:
    """
    Scans the dataset directory and computes structural and statistical metrics.
    """
    if not data_dir.exists():
        raise FileNotFoundError(f"Dataset directory not found at: {data_dir.resolve()}")

    report: Dict[str, Any] = {
        "dataset_path": str(data_dir.resolve()),
        "subjects": [],
        "exercises": [],
        "sensor_units": [],
        "execution_types": [],
        "file_counts": {
            "template_session_files": 0,
            "test_files": 0,
            "template_times_files": 0,
            "total_txt_files": 0,
        },
        "columns_verified": [],
        "missing_values_count": 0,
        "total_time_series_rows": 0,
        "sample_rate_hz": 25.0,
        "recording_durations_samples": {
            "min": None,
            "max": None,
            "mean": None,
        },
        "sensor_channel_stats": {},
        "template_times_summary": {},
    }

    # Discover subjects (s1, s2, ...)
    subject_dirs = sorted([d for d in data_dir.iterdir() if d.is_dir() and d.name.startswith("s")])
    report["subjects"] = [d.name for d in subject_dirs]

    # Discover exercises (e1, e2, ...)
    exercise_names = set()
    sensor_unit_names = set()
    template_session_files = []
    test_files = []
    template_times_files = []

    for s_dir in subject_dirs:
        for e_dir in sorted([d for d in s_dir.iterdir() if d.is_dir() and d.name.startswith("e")]):
            exercise_names.add(e_dir.name)
            tt_path = e_dir / "template_times.txt"
            if tt_path.exists():
                template_times_files.append(tt_path)
            for u_dir in sorted([d for d in e_dir.iterdir() if d.is_dir() and d.name.startswith("u")]):
                sensor_unit_names.add(u_dir.name)
                ts_path = u_dir / "template_session.txt"
                if ts_path.exists():
                    template_session_files.append(ts_path)
                t_path = u_dir / "test.txt"
                if t_path.exists():
                    test_files.append(t_path)

    report["exercises"] = sorted(list(exercise_names))
    report["sensor_units"] = sorted(list(sensor_unit_names))
    report["file_counts"]["template_session_files"] = len(template_session_files)
    report["file_counts"]["test_files"] = len(test_files)
    report["file_counts"]["template_times_files"] = len(template_times_files)
    report["file_counts"]["total_txt_files"] = (
        len(template_session_files) + len(test_files) + len(template_times_files)
    )

    # Inspect template_times.txt files
    exec_type_set = set()
    tt_durations = []
    for tt_file in template_times_files:
        df_tt = pd.read_csv(tt_file, sep=";")
        for _, row in df_tt.iterrows():
            etype = int(row["execution type"])
            exec_type_set.add(etype)
            duration = float(row["end"]) - float(row["start"])
            tt_durations.append({"execution_type": etype, "duration_samples": duration})

    report["execution_types"] = sorted(list(exec_type_set))
    report["template_times_summary"] = {
        "total_templates_annotated": len(tt_durations),
        "execution_type_labels": {
            1: "Correct execution",
            2: "Fast execution",
            3: "Low-amplitude execution"
        }
    }

    # Inspect all session recordings (both template_session.txt and test.txt)
    all_data_files = template_session_files + test_files
    unique_columns = set()
    total_nans = 0
    total_rows = 0
    recording_lengths = []

    # Sample statistics accumulators
    channel_samples: Dict[str, List[float]] = {}

    for idx, fpath in enumerate(all_data_files):
        df = pd.read_csv(fpath, sep=";")
        unique_columns.add(tuple(df.columns.tolist()))
        nan_count = int(df.isna().sum().sum())
        total_nans += nan_count
        row_count = len(df)
        total_rows += row_count
        recording_lengths.append(row_count)

        # Accumulate sample stats from a representative subset of recordings for performance
        if idx % 10 == 0:
            for col in df.columns:
                if col != "time index":
                    if col not in channel_samples:
                        channel_samples[col] = []
                    channel_samples[col].extend(df[col].iloc[::5].tolist())

    report["columns_verified"] = [list(cols) for cols in unique_columns]
    report["missing_values_count"] = total_nans
    report["total_time_series_rows"] = total_rows

    if recording_lengths:
        report["recording_durations_samples"]["min"] = int(np.min(recording_lengths))
        report["recording_durations_samples"]["max"] = int(np.max(recording_lengths))
        report["recording_durations_samples"]["mean"] = float(np.mean(recording_lengths))

    # Compute channel distributions
    for col, values in channel_samples.items():
        arr = np.array(values, dtype=np.float64)
        report["sensor_channel_stats"][col] = {
            "min": float(np.min(arr)),
            "max": float(np.max(arr)),
            "mean": float(np.mean(arr)),
            "std": float(np.std(arr)),
        }

    return report


def print_report(report: Dict[str, Any]) -> None:
    """Pretty prints the inspection report."""
    print("=" * 78)
    print("PHYSICAL THERAPY EXERCISES DATASET (Yurtman & Barshan 2014) - INSPECTION REPORT")
    print("=" * 78)
    print(f"Dataset Root Path : {report['dataset_path']}")
    print(f"Subjects ({len(report['subjects'])}): {', '.join(report['subjects'])}")
    print(f"Exercises ({len(report['exercises'])}): {', '.join(report['exercises'])}")
    print(f"Sensor Units ({len(report['sensor_units'])}): {', '.join(report['sensor_units'])}")
    print(f"Sampling Frequency: {report['sample_rate_hz']} Hz (dt = 0.04s)")
    print("-" * 78)
    print("FILE INVENTORY:")
    print(f"  - template_session.txt files : {report['file_counts']['template_session_files']}")
    print(f"  - test.txt files             : {report['file_counts']['test_files']}")
    print(f"  - template_times.txt files   : {report['file_counts']['template_times_files']}")
    print(f"  - Total text files           : {report['file_counts']['total_txt_files']}")
    print(f"  - Total recorded timesteps   : {report['total_time_series_rows']:,}")
    print(f"  - Missing values / NaNs      : {report['missing_values_count']}")
    print("-" * 78)
    print("RECORDING DURATIONS (Samples @ 25 Hz):")
    dur = report["recording_durations_samples"]
    print(f"  - Min  : {dur['min']} samples ({dur['min'] / 25.0:.1f} seconds)")
    print(f"  - Max  : {dur['max']} samples ({dur['max'] / 25.0:.1f} seconds)")
    print(f"  - Mean : {dur['mean']:.1f} samples ({dur['mean'] / 25.0:.1f} seconds)")
    print("-" * 78)
    print("VERIFIED COLUMN STRUCTURE:")
    for cols in report["columns_verified"]:
        print(f"  {cols}")
    print("-" * 78)
    print("EXECUTION TYPE ANNOTATIONS (from template_times.txt):")
    labels = report["template_times_summary"]["execution_type_labels"]
    for etype in report["execution_types"]:
        print(f"  - Execution Type {etype}: {labels.get(etype, 'Unknown')}")
    print("-" * 78)
    print("SENSOR CHANNEL RANGES & STATISTICAL MOMENTS:")
    print(f"  {'Channel':<12} | {'Min':<10} | {'Max':<10} | {'Mean':<10} | {'Std':<10} | {'Inferred Unit'}")
    print("  " + "-" * 74)
    for col, st in report["sensor_channel_stats"].items():
        if "acc" in col:
            unit = "m/s^2 (SI)"
        elif "gyr" in col:
            unit = "rad/s (SI)"
        elif "mag" in col:
            unit = "Normalized"
        else:
            unit = "-"
        print(f"  {col:<12} | {st['min']:>10.3f} | {st['max']:>10.3f} | {st['mean']:>10.3f} | {st['std']:>10.3f} | {unit}")
    print("=" * 78)


def main():
    parser = argparse.ArgumentParser(description="Inspect Physical Therapy Exercises Dataset")
    parser.add_argument(
        "--data-dir",
        type=str,
        default="physical+therapy+exercises+dataset",
        help="Path to unzipped dataset root",
    )
    parser.add_argument(
        "--output-json",
        type=str,
        default=None,
        help="Optional path to write inspection results as JSON",
    )
    args = parser.parse_args()

    report = inspect_dataset(Path(args.data_dir))
    print_report(report)

    if args.output_json:
        out_path = Path(args.output_json)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
        print(f"Wrote inspection report to {out_path.resolve()}")


if __name__ == "__main__":
    main()

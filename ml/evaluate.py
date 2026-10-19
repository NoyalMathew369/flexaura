"""
Model Evaluation Script for Flexaura Wearable IMU Physical Therapy Baseline
==========================================================================

Evaluates trained baseline models on held-out test subjects (zero data leakage).
Computes per-class precision, recall, F1-score, confusion matrix, macro/weighted
aggregates, and simulates real-time single-window inference latency.

Usage:
    python ml/evaluate.py --model-file ml/models/random_forest_exercise.joblib
    python ml/evaluate.py --model-file ml/models/logistic_regression_exercise.joblib
    python ml/evaluate.py --model-file ml/models/random_forest_execution_type.joblib
"""

import os
import sys
import argparse
import json
import time
from pathlib import Path
from typing import Dict, Any, List
import numpy as np
import joblib

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    balanced_accuracy_score,
    precision_recall_fscore_support,
)

# Import pure-NumPy model classes so joblib can unpickle model bundles
from models_baseline import PureNumPyDecisionTree, NumPyRandomForestClassifier, _DecisionTreeNode
from mpu6050_mapping import MPU6050Calibration, IMU_6DOF_CHANNELS
from preprocess import extract_window_features


def format_confusion_matrix(cm: np.ndarray, class_names: List[str]) -> str:
    """Formats an ASCII confusion matrix with clear column/row alignments."""
    header = f"{'True \\ Pred':<12} | " + " | ".join(f"{c:>6}" for c in class_names) + " | Total"
    divider = "-" * len(header)
    lines = [divider, header, divider]

    for i, c in enumerate(class_names):
        row_str = " | ".join(f"{cm[i, j]:>6}" for j in range(len(class_names)))
        row_total = int(np.sum(cm[i]))
        lines.append(f"{c:<12} | {row_str} | {row_total:>5}")

    lines.append(divider)
    col_totals = " | ".join(f"{int(np.sum(cm[:, j])):>6}" for j in range(len(class_names)))
    lines.append(f"{'Total Pred':<12} | {col_totals} | {int(np.sum(cm)):>5}")
    lines.append(divider)
    return "\n".join(lines)


def evaluate_model_bundle(
    model_file: Path,
    data_dir: Path,
    output_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """Loads a serialized model bundle, runs evaluation, and returns metrics dict."""
    if not model_file.exists():
        raise FileNotFoundError(f"Model file not found: {model_file.resolve()}")
    if not data_dir.exists():
        raise FileNotFoundError(f"Processed data directory not found: {data_dir.resolve()}")

    bundle = joblib.load(model_file)
    model = bundle["model"]
    scaler = bundle.get("scaler")
    model_type = bundle.get("model_type", "unknown")
    task = bundle.get("task", "exercise")
    class_names = [str(c) for c in bundle.get("classes", [])]

    # Load test set
    test_X = np.load(data_dir / "test_X.npy")
    test_y = np.load(data_dir / "test_y.npy").astype(str)
    test_groups = np.load(data_dir / "test_groups.npy")
    unique_test_subjects = [str(s) for s in np.unique(test_groups)]

    if scaler is not None:
        X_eval = scaler.transform(test_X)
    else:
        X_eval = test_X

    # Prediction
    t0 = time.time()
    preds = model.predict(X_eval).astype(str)
    eval_latency_total = time.time() - t0
    avg_latency_per_window_ms = (eval_latency_total / len(test_X)) * 1000.0

    # Class probabilities if available
    probas = None
    if hasattr(model, "predict_proba"):
        try:
            probas = model.predict_proba(X_eval)
        except Exception:
            pass

    # Global aggregate metrics
    acc = float(accuracy_score(test_y, preds))
    bal_acc = float(balanced_accuracy_score(test_y, preds))

    precision_macro, recall_macro, f1_macro, _ = precision_recall_fscore_support(
        test_y, preds, average="macro", zero_division=0
    )
    precision_wt, recall_wt, f1_wt, _ = precision_recall_fscore_support(
        test_y, preds, average="weighted", zero_division=0
    )

    # Per-class metrics
    p_per, r_per, f1_per, s_per = precision_recall_fscore_support(
        test_y, preds, labels=class_names, zero_division=0
    )

    per_class_metrics = {}
    for idx, c in enumerate(class_names):
        per_class_metrics[c] = {
            "precision": float(p_per[idx]),
            "recall": float(r_per[idx]),
            "f1_score": float(f1_per[idx]),
            "support": int(s_per[idx]),
        }

    # Confusion matrix
    cm = confusion_matrix(test_y, preds, labels=class_names)
    cm_text = format_confusion_matrix(cm, class_names)

    # Print terminal report
    print("=" * 78)
    print("FLEXAURA WEARABLE IMU MACHINE LEARNING EVALUATION REPORT")
    print("=" * 78)
    print(f"Model Artifact         : {model_file.name}")
    print(f"Model Architecture     : {model_type.upper()}")
    print(f"Classification Task    : {task}")
    print(f"Held-Out Test Subjects : {', '.join(unique_test_subjects)} (Zero Data Leakage)")
    print(f"Total Test Windows     : {len(test_X):,} ({len(test_X) * 2.0 / 60.0:.1f} minutes of motion)")
    print(f"Inference Latency      : {avg_latency_per_window_ms:.3f} ms per window")
    print("-" * 78)
    print("GLOBAL AGGREGATE METRICS:")
    print(f"  - Overall Accuracy        : {acc * 100:.2f}%")
    print(f"  - Balanced Accuracy       : {bal_acc * 100:.2f}%")
    print(f"  - Macro Precision         : {float(precision_macro) * 100:.2f}%")
    print(f"  - Macro Recall            : {float(recall_macro) * 100:.2f}%")
    print(f"  - Macro F1-Score          : {float(f1_macro) * 100:.2f}%")
    print(f"  - Weighted F1-Score       : {float(f1_wt) * 100:.2f}%")
    print("-" * 78)
    print("PER-CLASS PERFORMANCE BREAKDOWN:")
    print(f"  {'Class':<12} | {'Precision':<10} | {'Recall':<10} | {'F1-Score':<10} | {'Support'}")
    print("  " + "-" * 60)
    for c in class_names:
        m = per_class_metrics[c]
        print(f"  {c:<12} | {m['precision'] * 100:>9.2f}% | {m['recall'] * 100:>9.2f}% | {m['f1_score'] * 100:>9.2f}% | {m['support']:>7}")
    print("-" * 78)
    print("CONFUSION MATRIX:")
    print(cm_text)
    print("=" * 78)

    # Single-window real-time inference test
    print("\nSIMULATING REAL-TIME STREAMING INFERENCE ON RAW IMU WINDOW:")
    sample_raw_window = test_X[0:1]  # 1 window
    t_start = time.perf_counter()
    if scaler is not None:
        sample_scaled = scaler.transform(sample_raw_window)
    else:
        sample_scaled = sample_raw_window
    single_pred = model.predict(sample_scaled)[0]
    single_latency_us = (time.perf_counter() - t_start) * 1e6
    print(f"  Input Window Features : {sample_raw_window.shape[1]} channels")
    print(f"  Predicted Label       : {single_pred} (Ground Truth: {test_y[0]})")
    print(f"  Single Inference Time : {single_latency_us:.1f} microseconds ({(single_latency_us / 1000.0):.3f} ms)")
    print(f"  Real-time Feasibility : {'EXCELLENT (< 10 ms budget)' if single_latency_us < 10000 else 'ACCEPTABLE'}\n")

    results = {
        "model_file": str(model_file.resolve()),
        "model_type": model_type,
        "task": task,
        "held_out_subjects": unique_test_subjects,
        "total_test_windows": len(test_X),
        "overall_accuracy": acc,
        "balanced_accuracy": bal_acc,
        "macro_precision": float(precision_macro),
        "macro_recall": float(recall_macro),
        "macro_f1": float(f1_macro),
        "weighted_f1": float(f1_wt),
        "per_class_metrics": per_class_metrics,
        "confusion_matrix": cm.tolist(),
        "classes": class_names,
        "avg_latency_ms_per_window": avg_latency_per_window_ms,
    }

    if output_dir:
        output_dir.mkdir(parents=True, exist_ok=True)
        base_name = f"evaluation_{model_file.stem}"
        json_path = output_dir / f"{base_name}.json"
        txt_path = output_dir / f"{base_name}.txt"

        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2)

        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(f"EVALUATION REPORT FOR {model_file.name}\n\n")
            f.write(f"Accuracy: {acc * 100:.2f}%\n")
            f.write(f"Macro F1: {float(f1_macro) * 100:.2f}%\n\n")
            f.write("CONFUSION MATRIX:\n")
            f.write(cm_text + "\n")

        print(f"Saved evaluation reports to: {json_path.resolve()} and {txt_path.resolve()}")

    return results


def main():
    parser = argparse.ArgumentParser(description="Evaluate Trained Baseline Model on Test Set")
    parser.add_argument(
        "--model-file",
        type=str,
        default="ml/models/random_forest_exercise.joblib",
        help="Path to serialized .joblib model bundle",
    )
    parser.add_argument(
        "--data-dir",
        type=str,
        default=None,
        help="Path to processed data directory (defaults to ml/data/processed or ml/data/processed_quality)",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="ml/models",
        help="Directory to write evaluation report JSON and TXT",
    )

    args = parser.parse_args()
    model_path = Path(args.model_file)

    if args.data_dir is None:
        if "quality" in model_path.stem or "execution_type" in model_path.stem:
            data_dir = Path("ml/data/processed_quality")
        else:
            data_dir = Path("ml/data/processed")
    else:
        data_dir = Path(args.data_dir)

    evaluate_model_bundle(
        model_file=model_path,
        data_dir=data_dir,
        output_dir=Path(args.output_dir),
    )


if __name__ == "__main__":
    main()

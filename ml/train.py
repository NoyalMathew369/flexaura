"""
Training Script for Flexaura Wearable IMU Physical Therapy Baseline Models
========================================================================

Trains a baseline classifier on preprocessed time-series windows, conducts
Leave-One-Subject-Out cross-validation across training subjects, evaluates on
the held-out test subject, and saves serialized model artifacts.

Usage:
    python ml/train.py --model random_forest --task exercise
    python ml/train.py --model logistic_regression --task exercise
    python ml/train.py --model random_forest --task execution_type
"""

import os
import sys
import argparse
import json
import time
from pathlib import Path
from typing import Dict, Any, Tuple
import numpy as np
import joblib

from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import GroupKFold
from sklearn.metrics import accuracy_score, f1_score

from models_baseline import build_model


def run_subject_cross_validation(
    X: np.ndarray,
    y: np.ndarray,
    groups: np.ndarray,
    model_type: str,
    random_state: int = 42,
    **model_kwargs: Any,
) -> Dict[str, Any]:
    """
    Executes Leave-One-Subject-Out cross validation on the training subjects.
    Guarantees no subject overlap between folds.
    """
    unique_subjects = np.unique(groups)
    n_splits = len(unique_subjects)

    if n_splits < 2:
        return {"mean_cv_accuracy": None, "fold_scores": {}}

    gkf = GroupKFold(n_splits=n_splits)
    fold_scores = {}
    use_scaler = model_type in ("logistic_regression", "mlp", "lda")

    print(f"\nRunning {n_splits}-Fold Cross-Validation across training subjects ({', '.join(unique_subjects)})...")

    for fold_idx, (train_idx, val_idx) in enumerate(gkf.split(X, y, groups=groups)):
        val_subject = str(np.unique(groups[val_idx])[0])
        X_tr, y_tr = X[train_idx], y[train_idx]
        X_val, y_val = X[val_idx], y[val_idx]

        if use_scaler:
            scaler = StandardScaler()
            X_tr = scaler.fit_transform(X_tr)
            X_val = scaler.transform(X_val)

        clf = build_model(model_type, random_state=random_state, **model_kwargs)
        clf.fit(X_tr, y_tr)
        preds = clf.predict(X_val)

        acc = float(accuracy_score(y_val, preds))
        macro_f1 = float(f1_score(y_val, preds, average="macro"))
        fold_scores[val_subject] = {
            "accuracy": acc,
            "macro_f1": macro_f1,
            "samples": len(y_val),
        }
        print(f"  Fold {fold_idx + 1} (Holdout Subject {val_subject:<2}): Accuracy = {acc * 100:.2f}%, Macro F1 = {macro_f1 * 100:.2f}%")

    mean_acc = float(np.mean([s["accuracy"] for s in fold_scores.values()]))
    mean_f1 = float(np.mean([s["macro_f1"] for s in fold_scores.values()]))
    print(f"-> Mean Cross-Validation Across Subjects: Accuracy = {mean_acc * 100:.2f}%, Macro F1 = {mean_f1 * 100:.2f}%\n")

    return {
        "mean_cv_accuracy": mean_acc,
        "mean_cv_macro_f1": mean_f1,
        "fold_scores": fold_scores,
    }


def train_pipeline(
    data_dir: Path,
    models_dir: Path,
    model_type: str = "random_forest",
    task: str = "exercise",
    n_estimators: int = 25,
    max_depth: int = 12,
    random_state: int = 42,
) -> Dict[str, Any]:
    """Loads preprocessed data, runs CV, fits full model, and saves artifacts."""
    if not data_dir.exists():
        raise FileNotFoundError(f"Processed data directory not found: {data_dir.resolve()}. Run preprocess.py first.")

    train_X = np.load(data_dir / "train_X.npy")
    train_y = np.load(data_dir / "train_y.npy")
    train_groups = np.load(data_dir / "train_groups.npy")

    test_X = np.load(data_dir / "test_X.npy")
    test_y = np.load(data_dir / "test_y.npy")
    test_groups = np.load(data_dir / "test_groups.npy")

    meta_path = data_dir / "metadata.json"
    metadata = {}
    if meta_path.exists():
        with open(meta_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)

    print("=" * 78)
    print(f"FLEXAURA IMU MACHINE LEARNING PIPELINE - TRAINING ({model_type.upper()})")
    print("=" * 78)
    print(f"Task                   : {task}")
    print(f"Training Samples       : {train_X.shape[0]} windows across subjects {np.unique(train_groups)}")
    print(f"Test Samples           : {test_X.shape[0]} windows on held-out subject {np.unique(test_groups)}")
    print(f"Feature Dimensions     : {train_X.shape[1]}")
    print(f"Target Classes ({len(np.unique(train_y))}): {', '.join(sorted(np.unique(train_y)))}")

    model_kwargs = {}
    if model_type in ("random_forest", "rf"):
        model_kwargs = {"n_estimators": n_estimators, "max_depth": max_depth}

    # 1. Subject Cross-Validation
    cv_results = run_subject_cross_validation(
        X=train_X,
        y=train_y,
        groups=train_groups,
        model_type=model_type,
        random_state=random_state,
        **model_kwargs,
    )

    # 2. Final Training on all training subjects
    use_scaler = model_type in ("logistic_regression", "mlp", "lda")
    scaler = None
    X_train_final = train_X
    X_test_final = test_X

    if use_scaler:
        scaler = StandardScaler()
        X_train_final = scaler.fit_transform(train_X)
        X_test_final = scaler.transform(test_X)

    t0 = time.time()
    final_model = build_model(model_type, random_state=random_state, **model_kwargs)
    final_model.fit(X_train_final, train_y)
    train_time = time.time() - t0
    print(f"Trained final {model_type} model on all {train_X.shape[0]} samples in {train_time:.2f} seconds.")

    # 3. Quick Test Set Evaluation Check
    test_preds = final_model.predict(X_test_final)
    test_acc = float(accuracy_score(test_y, test_preds))
    test_f1 = float(f1_score(test_y, test_preds, average="macro"))
    print(f"Held-Out Subject Test Accuracy : {test_acc * 100:.2f}%")
    print(f"Held-Out Subject Macro F1-Score: {test_f1 * 100:.2f}%")

    # 4. Save Artifacts
    models_dir.mkdir(parents=True, exist_ok=True)
    artifact_name = f"{model_type}_{task}"
    model_file = models_dir / f"{artifact_name}.joblib"

    artifact_bundle = {
        "model": final_model,
        "scaler": scaler,
        "model_type": model_type,
        "task": task,
        "classes": sorted(list(np.unique(train_y))),
        "feature_names": metadata.get("feature_names", []),
        "metadata": metadata,
        "train_time_sec": train_time,
        "test_acc": test_acc,
        "test_f1": test_f1,
        "cv_results": cv_results,
    }

    joblib.dump(artifact_bundle, model_file)
    print(f"Saved trained model bundle to: {model_file.resolve()}")

    # Save summary JSON
    summary = {
        "model_type": model_type,
        "task": task,
        "model_file": str(model_file.resolve()),
        "train_samples": int(train_X.shape[0]),
        "test_samples": int(test_X.shape[0]),
        "num_features": int(train_X.shape[1]),
        "test_accuracy": test_acc,
        "test_macro_f1": test_f1,
        "train_time_seconds": train_time,
        "cv_summary": cv_results,
    }
    with open(models_dir / f"{artifact_name}_summary.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    return summary


def main():
    parser = argparse.ArgumentParser(description="Train Baseline Classifier for Physical Therapy IMU")
    parser.add_argument(
        "--model",
        type=str,
        default="random_forest",
        choices=["random_forest", "logistic_regression", "mlp", "lda"],
        help="Classifier architecture to train",
    )
    parser.add_argument(
        "--task",
        type=str,
        default="exercise",
        choices=["exercise", "execution_type"],
        help="Classification task target",
    )
    parser.add_argument(
        "--data-dir",
        type=str,
        default=None,
        help="Path to preprocessed data directory (defaults to ml/data/processed or ml/data/processed_quality)",
    )
    parser.add_argument(
        "--models-dir",
        type=str,
        default="ml/models",
        help="Directory to save trained model artifacts",
    )
    parser.add_argument("--n-estimators", type=int, default=25, help="Number of trees for Random Forest")
    parser.add_argument("--max-depth", type=int, default=12, help="Maximum tree depth")
    parser.add_argument("--random-state", type=int, default=42, help="Random seed for reproducibility")

    args = parser.parse_args()

    if args.data_dir is None:
        data_dir = Path("ml/data/processed") if args.task == "exercise" else Path("ml/data/processed_quality")
    else:
        data_dir = Path(args.data_dir)

    train_pipeline(
        data_dir=data_dir,
        models_dir=Path(args.models_dir),
        model_type=args.model,
        task=args.task,
        n_estimators=args.n_estimators,
        max_depth=args.max_depth,
        random_state=args.random_state,
    )


if __name__ == "__main__":
    main()

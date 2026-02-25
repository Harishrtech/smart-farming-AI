"""
train_model.py – Train and save the Random Forest crop recommendation model.

Usage:
    python train_model.py
    python train_model.py --dataset path/to/crop_data.csv --output my_model.pkl
"""

import os
import sys
import argparse
import pickle
import logging
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings("ignore")

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("train_model")

# ─── Feature Columns ──────────────────────────────────────────────────────────
FEATURE_COLS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_COL   = "label"

# ─── Augment Dataset ──────────────────────────────────────────────────────────
def augment_data(df: pd.DataFrame, factor: int = 3, noise_pct: float = 0.04) -> pd.DataFrame:
    """Add Gaussian noise to numeric columns to expand dataset size."""
    augmented = [df]
    numeric_cols = [c for c in FEATURE_COLS if c in df.columns]
    rng = np.random.RandomState(42)
    for _ in range(factor):
        noisy = df.copy()
        for col in numeric_cols:
            std = df[col].std() * noise_pct
            noisy[col] = noisy[col] + rng.normal(0, std, size=len(df))
            noisy[col] = noisy[col].clip(lower=0)
        augmented.append(noisy)
    return pd.concat(augmented, ignore_index=True)


# ─── Main Training Function ───────────────────────────────────────────────────
def train(dataset_path: str, output_path: str) -> None:
    dataset_path = Path(dataset_path)
    output_path  = Path(output_path)

    # 1. Load dataset
    if not dataset_path.exists():
        logger.error("Dataset not found at '%s'. Please provide crop_dataset.csv.", dataset_path)
        sys.exit(1)

    logger.info("Loading dataset from '%s' …", dataset_path)
    df = pd.read_csv(dataset_path)
    logger.info("Raw dataset shape: %s", df.shape)
    logger.info("Columns found: %s", list(df.columns))

    # 2. Validate columns
    required = FEATURE_COLS + [TARGET_COL]
    missing = [c for c in required if c not in df.columns]
    if missing:
        logger.error("Missing columns in dataset: %s", missing)
        sys.exit(1)

    # 3. Clean data
    before = len(df)
    df.dropna(subset=required, inplace=True)
    df.drop_duplicates(inplace=True)
    logger.info("After cleaning: %d rows (removed %d)", len(df), before - len(df))

    unique_crops = df[TARGET_COL].unique()
    logger.info("Unique crops (%d): %s", len(unique_crops), sorted(unique_crops))

    # 4. Augment
    df = augment_data(df, factor=3)
    logger.info("After augmentation: %d rows", len(df))

    # 5. Encode labels
    le = LabelEncoder()
    df["label_enc"] = le.fit_transform(df[TARGET_COL])

    X = df[FEATURE_COLS].values
    y = df["label_enc"].values

    # 6. Train/test split (stratified)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    logger.info("Train: %d samples | Test: %d samples", len(X_train), len(X_test))

    # 7. Build pipeline (scaler + RF)
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("rf", RandomForestClassifier(
            n_estimators=200,
            max_depth=None,
            min_samples_split=3,
            min_samples_leaf=1,
            max_features="sqrt",
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
        )),
    ])

    # 8. Cross-validation
    logger.info("Running 5-fold cross-validation …")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(pipeline, X_train, y_train, cv=cv, scoring="accuracy", n_jobs=-1)
    logger.info("CV Accuracy: %.4f ± %.4f", cv_scores.mean(), cv_scores.std())

    # 9. Final fit
    logger.info("Fitting final model on full training set …")
    pipeline.fit(X_train, y_train)

    # 10. Evaluate
    y_pred   = pipeline.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    logger.info("Test Accuracy: %.4f (%.2f%%)", accuracy, accuracy * 100)

    report = classification_report(y_test, y_pred, target_names=le.classes_, zero_division=0)
    logger.info("Classification Report:\n%s", report)

    # 11. Feature importance
    rf_model = pipeline.named_steps["rf"]
    importances = rf_model.feature_importances_
    feat_imp = dict(zip(FEATURE_COLS, [round(float(i), 4) for i in importances]))
    sorted_fi = dict(sorted(feat_imp.items(), key=lambda x: x[1], reverse=True))
    logger.info("Feature Importances: %s", sorted_fi)

    # 12. Save model
    payload = {
        "model":           pipeline,
        "label_encoder":   le,
        "feature_columns": FEATURE_COLS,
        "accuracy":        round(accuracy, 4),
        "cv_accuracy":     round(cv_scores.mean(), 4),
        "feature_importance": sorted_fi,
        "classes":         list(le.classes_),
        "trained_on":      str(pd.Timestamp.now()),
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "wb") as f:
        pickle.dump(payload, f, protocol=pickle.HIGHEST_PROTOCOL)

    logger.info("Model saved to '%s' ✓", output_path)
    logger.info("=" * 60)
    logger.info("Training complete!")
    logger.info("  CV Accuracy  : %.2f%%", cv_scores.mean() * 100)
    logger.info("  Test Accuracy: %.2f%%", accuracy * 100)
    logger.info("  Classes      : %d crops", len(le.classes_))
    logger.info("=" * 60)


# ─── Entry Point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train crop recommendation model")
    parser.add_argument("--dataset", default="crop_dataset.csv", help="Path to crop dataset CSV")
    parser.add_argument("--output",  default="crop_model.pkl",   help="Output path for model pickle")
    args = parser.parse_args()
    train(args.dataset, args.output)

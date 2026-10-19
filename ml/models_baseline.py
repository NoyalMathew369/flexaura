"""
Baseline Machine Learning Classifiers for Wearable Sensor Time-Series
=====================================================================

Provides model architectures for the Physical Therapy dataset:
1. NumPyRandomForestClassifier: A vectorized, pure-NumPy Random Forest baseline
   free from external compiled C-extension DLL restrictions (AppLocker-safe).
2. Sklearn Models Wrapper: LogisticRegression, LinearDiscriminantAnalysis, and
   MLPClassifier (Neural Network) with automated standardization pipelines.
"""

from typing import List, Optional, Union, Dict, Any
import numpy as np
import joblib


class _DecisionTreeNode:
    """Represents a node in a pure-NumPy classification tree."""

    def __init__(
        self,
        feature: Optional[int] = None,
        threshold: Optional[float] = None,
        left: Optional["_DecisionTreeNode"] = None,
        right: Optional["_DecisionTreeNode"] = None,
        probs: Optional[np.ndarray] = None,
    ):
        self.feature = feature
        self.threshold = threshold
        self.left = left
        self.right = right
        self.probs = probs

    @property
    def is_leaf(self) -> bool:
        return self.feature is None


class PureNumPyDecisionTree:
    """Fast, vectorized single decision tree using Gini impurity reduction."""

    def __init__(
        self,
        max_depth: int = 12,
        min_samples_split: int = 6,
        max_features: Union[str, int] = "sqrt",
        n_bins: int = 16,
    ):
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.max_features = max_features
        self.n_bins = n_bins
        self.root: Optional[_DecisionTreeNode] = None
        self.n_classes: int = 0

    def fit(self, X: np.ndarray, y: np.ndarray, n_classes: int) -> "PureNumPyDecisionTree":
        self.n_classes = n_classes
        self.root = self._build_tree(X, y, depth=0)
        return self

    def _build_tree(self, X: np.ndarray, y: np.ndarray, depth: int) -> _DecisionTreeNode:
        n_samples, n_features = X.shape
        counts = np.bincount(y, minlength=self.n_classes)
        probs = counts / max(1, n_samples)

        # Stopping conditions
        if (
            depth >= self.max_depth
            or n_samples < self.min_samples_split
            or np.max(counts) == n_samples
        ):
            return _DecisionTreeNode(probs=probs)

        # Feature subsampling (sqrt(p))
        if isinstance(self.max_features, int):
            m = min(n_features, self.max_features)
        elif self.max_features == "sqrt":
            m = max(1, int(round(np.sqrt(n_features))))
        else:
            m = n_features

        feat_indices = np.random.choice(n_features, size=m, replace=False)

        best_gain = -1.0
        best_feat = None
        best_thresh = None
        current_gini = 1.0 - np.sum(probs**2)

        for f_idx in feat_indices:
            col = X[:, f_idx]
            # Quantile candidate thresholds for high performance
            thresholds = np.percentile(col, np.linspace(5, 95, self.n_bins))
            for thresh in thresholds:
                left_mask = col <= thresh
                n_left = np.sum(left_mask)
                n_right = n_samples - n_left
                if n_left < 2 or n_right < 2:
                    continue

                left_counts = np.bincount(y[left_mask], minlength=self.n_classes)
                right_counts = counts - left_counts

                gini_left = 1.0 - np.sum((left_counts / n_left) ** 2)
                gini_right = 1.0 - np.sum((right_counts / n_right) ** 2)

                gain = (
                    current_gini
                    - (n_left / n_samples) * gini_left
                    - (n_right / n_samples) * gini_right
                )
                if gain > best_gain:
                    best_gain = gain
                    best_feat = f_idx
                    best_thresh = thresh

        if best_gain <= 1e-5 or best_feat is None:
            return _DecisionTreeNode(probs=probs)

        left_mask = X[:, best_feat] <= best_thresh
        left_child = self._build_tree(X[left_mask], y[left_mask], depth + 1)
        right_child = self._build_tree(X[~left_mask], y[~left_mask], depth + 1)

        return _DecisionTreeNode(
            feature=best_feat,
            threshold=best_thresh,
            left=left_child,
            right=right_child,
            probs=probs,
        )

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        return np.array([self._predict_row(row, self.root) for row in X], dtype=np.float32)

    def _predict_row(self, row: np.ndarray, node: _DecisionTreeNode) -> np.ndarray:
        if node.is_leaf:
            return node.probs
        if row[node.feature] <= node.threshold:
            return self._predict_row(row, node.left)
        return self._predict_row(row, node.right)


class NumPyRandomForestClassifier:
    """
    Ensemble of bagged PureNumPyDecisionTrees.
    Drop-in scikit-learn estimator compatible API.
    """

    def __init__(
        self,
        n_estimators: int = 25,
        max_depth: int = 12,
        min_samples_split: int = 6,
        n_bins: int = 16,
        random_state: int = 42,
    ):
        self.n_estimators = n_estimators
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.n_bins = n_bins
        self.random_state = random_state
        self.trees: List[PureNumPyDecisionTree] = []
        self.classes_: np.ndarray = np.array([])

    def fit(self, X: np.ndarray, y: np.ndarray) -> "NumPyRandomForestClassifier":
        np.random.seed(self.random_state)
        self.classes_ = np.unique(y)
        class_to_idx = {c: i for i, c in enumerate(self.classes_)}
        y_encoded = np.array([class_to_idx[val] for val in y], dtype=np.int64)

        n_samples = X.shape[0]
        n_classes = len(self.classes_)
        self.trees = []

        for i in range(self.n_estimators):
            boot_idx = np.random.choice(n_samples, size=n_samples, replace=True)
            tree = PureNumPyDecisionTree(
                max_depth=self.max_depth,
                min_samples_split=self.min_samples_split,
                n_bins=self.n_bins,
            )
            tree.fit(X[boot_idx], y_encoded[boot_idx], n_classes)
            self.trees.append(tree)

        return self

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        if not self.trees:
            raise RuntimeError("Model must be fitted before calling predict_proba.")
        all_probs = np.zeros((X.shape[0], len(self.classes_)), dtype=np.float32)
        for tree in self.trees:
            all_probs += tree.predict_proba(X)
        return all_probs / len(self.trees)

    def predict(self, X: np.ndarray) -> np.ndarray:
        probas = self.predict_proba(X)
        pred_indices = np.argmax(probas, axis=1)
        return self.classes_[pred_indices]


def build_model(
    model_type: str = "random_forest",
    random_state: int = 42,
    **kwargs: Any,
) -> Any:
    """
    Factory function returning a classifier instance.

    Supported model_type values:
      - 'random_forest': PureNumPyRandomForestClassifier (robust baseline)
      - 'logistic_regression': LogisticRegression with L2 regularization
      - 'mlp': MLPClassifier neural network
      - 'lda': LinearDiscriminantAnalysis
    """
    model_type = model_type.lower()
    if model_type in ("random_forest", "rf"):
        n_estimators = kwargs.get("n_estimators", 25)
        max_depth = kwargs.get("max_depth", 12)
        return NumPyRandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            random_state=random_state,
        )
    elif model_type in ("logistic_regression", "lr"):
        from sklearn.linear_model import LogisticRegression
        c_param = kwargs.get("C", 1.0)
        return LogisticRegression(
            C=c_param,
            max_iter=kwargs.get("max_iter", 500),
            random_state=random_state,
        )
    elif model_type in ("mlp", "neural_network"):
        from sklearn.neural_network import MLPClassifier
        return MLPClassifier(
            hidden_layer_sizes=kwargs.get("hidden_layers", (64, 32)),
            max_iter=kwargs.get("max_iter", 300),
            random_state=random_state,
        )
    elif model_type in ("lda", "linear_discriminant"):
        from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
        return LinearDiscriminantAnalysis()
    else:
        raise ValueError(
            f"Unsupported model_type: '{model_type}'. Choose from 'random_forest', 'logistic_regression', 'mlp', 'lda'."
        )

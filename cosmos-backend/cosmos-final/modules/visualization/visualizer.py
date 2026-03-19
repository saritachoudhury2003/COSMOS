import pandas as pd
import numpy as np


class DataVisualizer:

    @staticmethod
    def visualize(df: pd.DataFrame) -> dict:
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        cat_cols     = df.select_dtypes(include="object").columns.tolist()

        result = {
            "overview": {
                "rows":                len(df),
                "columns":             len(df.columns),
                "numeric_columns":     numeric_cols,
                "categorical_columns": cat_cols,
                "total_nulls":         int(df.isnull().sum().sum()),
                "duplicate_rows":      int(df.duplicated().sum()),
            }
        }

        # ── Summary statistics ────────────────────────────────────────────────
        result["summary_stats"] = {}
        for col in numeric_cols:
            result["summary_stats"][col] = {
                "min":    DataVisualizer._safe_float(df[col].min()),
                "max":    DataVisualizer._safe_float(df[col].max()),
                "mean":   DataVisualizer._safe_float(df[col].mean()),
                "median": DataVisualizer._safe_float(df[col].median()),
                "std":    DataVisualizer._safe_float(df[col].std()),
                "nulls":  int(df[col].isnull().sum()),
                "skew":   DataVisualizer._safe_float(df[col].skew()),
            }

        # ── Histogram distributions (for bar charts on frontend) ──────────────
        result["distributions"] = {}
        for col in numeric_cols[:8]:
            counts, edges = np.histogram(df[col].dropna(), bins=10)
            result["distributions"][col] = {
                "labels": [f"{round(edges[i], 2)}–{round(edges[i+1], 2)}" for i in range(len(edges)-1)],
                "values": counts.tolist(),
            }

        # ── Correlation matrix ────────────────────────────────────────────────
        if len(numeric_cols) >= 2:
            corr = df[numeric_cols].corr().round(3)
            result["correlation"] = {
                "columns":   numeric_cols,
                "matrix":    [[DataVisualizer._safe_float(v) for v in row] for row in corr.values],
                "top_pairs": DataVisualizer._top_pairs(corr, numeric_cols),
            }

        # ── Categorical value counts ──────────────────────────────────────────
        result["value_counts"] = {}
        for col in cat_cols[:5]:
            vc = df[col].value_counts().head(10)
            result["value_counts"][col] = {
                "labels": vc.index.tolist(),
                "values": vc.values.tolist(),
            }

        return result

    @staticmethod
    def _safe_float(val) -> float | None:
        try:
            v = float(val)
            return round(v, 4) if not (v != v) else None   # NaN check
        except Exception:
            return None

    @staticmethod
    def _top_pairs(corr, cols, n=5):
        pairs = []
        for i in range(len(cols)):
            for j in range(i+1, len(cols)):
                pairs.append({
                    "col_a":       cols[i],
                    "col_b":       cols[j],
                    "correlation": round(float(corr.iloc[i, j]), 3),
                })
        pairs.sort(key=lambda x: abs(x["correlation"]), reverse=True)
        return pairs[:n]

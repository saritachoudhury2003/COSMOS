import pandas as pd
import numpy as np


class FeatureEngineer:

    @staticmethod
    def engineer(df: pd.DataFrame) -> dict:
        original_cols = list(df.columns)
        numeric_cols  = df.select_dtypes(include=[np.number]).columns.tolist()
        new_features  = []

        # 1. Ratios between numeric column pairs
        for i in range(min(len(numeric_cols), 4)):
            for j in range(i+1, min(len(numeric_cols), 5)):
                a, b = numeric_cols[i], numeric_cols[j]
                new_col = f"{a}_per_{b}"
                df[new_col] = (df[a] / df[b].replace(0, np.nan)).round(4)
                new_features.append({
                    "name":    new_col,
                    "type":    "ratio",
                    "formula": f"{a} / {b}",
                })

        # 2. Log transform for positively-skewed numeric columns
        for col in numeric_cols[:5]:
            if df[col].dropna().min() > 0:
                skew = float(df[col].skew())
                if abs(skew) > 1.0:
                    new_col = f"log_{col}"
                    df[new_col] = np.log1p(df[col]).round(4)
                    new_features.append({
                        "name":    new_col,
                        "type":    "log_transform",
                        "formula": f"log1p({col})",
                        "original_skew": round(skew, 3),
                    })

        # 3. Row-level aggregations across numeric columns
        if len(numeric_cols) >= 3:
            df["numeric_row_sum"]  = df[numeric_cols].sum(axis=1).round(4)
            df["numeric_row_mean"] = df[numeric_cols].mean(axis=1).round(4)
            new_features += [
                {"name": "numeric_row_sum",  "type": "aggregation", "formula": "sum(all numeric cols)"},
                {"name": "numeric_row_mean", "type": "aggregation", "formula": "mean(all numeric cols)"},
            ]

        # 4. Missing-value indicator flags
        for col in original_cols:
            if df[col].isnull().sum() > 0:
                flag = f"is_{col}_missing"
                df[flag] = df[col].isnull().astype(int)
                new_features.append({
                    "name":    flag,
                    "type":    "null_flag",
                    "formula": f"1 if {col} is null else 0",
                })

        return {
            "status":               "success",
            "original_col_count":   len(original_cols),
            "new_col_count":        len(df.columns),
            "features_created":     len(new_features),
            "new_features":         new_features,
            "all_columns":          list(df.columns),
            "preview":              df.head(10).to_dict(orient="records"),
        }

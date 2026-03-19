import pandas as pd
import numpy as np
import re


class DataCleaner:

    @staticmethod
    def clean(df: pd.DataFrame) -> dict:
        report = []
        original_shape = df.shape
        df = df.copy()

        # ── 1. Remove fully empty rows and columns ────────────────────────────
        empty_rows = int(df.isnull().all(axis=1).sum())
        df = df.dropna(how="all")
        if empty_rows:
            report.append(f"Removed {empty_rows} fully empty rows")

        empty_cols = [c for c in df.columns if df[c].isnull().all()]
        df = df.drop(columns=empty_cols)
        if empty_cols:
            report.append(f"Removed {len(empty_cols)} fully empty columns: {empty_cols}")

        # ── 2. Remove duplicate rows ──────────────────────────────────────────
        dupes = int(df.duplicated().sum())
        df = df.drop_duplicates()
        if dupes:
            report.append(f"Removed {dupes} duplicate rows")

        # ── 3. Standardize column names ───────────────────────────────────────
        old_cols = list(df.columns)
        df.columns = (
            df.columns
            .str.strip()
            .str.lower()
            .str.replace(r"[\s\-\.\/\\]+", "_", regex=True)
            .str.replace(r"[^\w]", "", regex=True)
            .str.replace(r"_+", "_", regex=True)
            .str.strip("_")
        )
        renamed = sum(1 for o, n in zip(old_cols, df.columns) if o != n)
        if renamed:
            report.append(f"Renamed {renamed} columns to snake_case")

        # ── 4. Strip whitespace from all string columns ───────────────────────
        str_cols = df.select_dtypes(include="object").columns
        for col in str_cols:
            df[col] = df[col].astype(str).str.strip()
            df[col] = df[col].replace("nan", np.nan)
        if len(str_cols):
            report.append(f"Stripped whitespace from {len(str_cols)} text columns")

        # ── 5. Fix data types — auto-convert mistyped columns ─────────────────
        type_fixes = {}
        for col in df.select_dtypes(include="object").columns:
            # Try numeric
            converted = pd.to_numeric(df[col], errors="coerce")
            if converted.notna().sum() / max(len(df), 1) > 0.8:
                df[col] = converted
                type_fixes[col] = "text → numeric"
                continue
            # Try datetime
            try:
                converted_dt = pd.to_datetime(df[col], errors="coerce", infer_datetime_format=True)
                if converted_dt.notna().sum() / max(len(df), 1) > 0.8:
                    df[col] = converted_dt
                    type_fixes[col] = "text → datetime"
                    continue
            except Exception:
                pass
        if type_fixes:
            report.append(f"Fixed data types in {len(type_fixes)} columns: {type_fixes}")

        # ── 6. Standardize text values ────────────────────────────────────────
        text_fixes = 0
        for col in df.select_dtypes(include="object").columns:
            # Lowercase + strip
            df[col] = df[col].str.lower().str.strip()
            # Collapse multiple spaces
            df[col] = df[col].str.replace(r"\s+", " ", regex=True)
            # Remove special characters (keep letters, numbers, spaces, basic punctuation)
            df[col] = df[col].str.replace(r"[^\w\s\.,\-]", "", regex=True)
            text_fixes += 1
        if text_fixes:
            report.append(f"Standardized text in {text_fixes} string columns")

        # ── 7. Standardize date formats ───────────────────────────────────────
        date_cols = df.select_dtypes(include=["datetime64"]).columns.tolist()
        for col in df.select_dtypes(include="object").columns:
            sample = df[col].dropna().head(20)
            date_like = sample.str.match(
                r"\d{1,4}[-/\.]\d{1,2}[-/\.]\d{1,4}", na=False
            ).sum()
            if date_like > len(sample) * 0.5:
                try:
                    df[col] = pd.to_datetime(df[col], errors="coerce", infer_datetime_format=True)
                    date_cols.append(col)
                except Exception:
                    pass
        if date_cols:
            report.append(f"Standardized date format in {len(date_cols)} columns: {date_cols}")

        # ── 8. Handle null / missing values ───────────────────────────────────
        null_actions = {}
        for col in df.columns:
            null_count = int(df[col].isnull().sum())
            if null_count == 0:
                continue

            null_pct = null_count / len(df)

            # Drop column if >70% null
            if null_pct > 0.70:
                df = df.drop(columns=[col])
                null_actions[col] = {
                    "strategy": "dropped_column",
                    "reason": f"{round(null_pct*100, 1)}% null",
                    "nulls": null_count,
                }
                continue

            if pd.api.types.is_numeric_dtype(df[col]):
                skew = float(df[col].skew()) if df[col].notna().sum() > 1 else 0
                if abs(skew) > 1.0:
                    # Skewed → use median (more robust)
                    fill_val = round(float(df[col].median()), 4)
                    strategy = "median"
                else:
                    fill_val = round(float(df[col].mean()), 4)
                    strategy = "mean"
                df[col] = df[col].fillna(fill_val)
                null_actions[col] = {"strategy": strategy, "value": fill_val, "nulls_filled": null_count}

            elif pd.api.types.is_datetime64_any_dtype(df[col]):
                # Dates → forward fill then backward fill
                df[col] = df[col].ffill().bfill()
                null_actions[col] = {"strategy": "ffill+bfill", "nulls_filled": null_count}

            else:
                # Categorical → mode
                mode_series = df[col].mode()
                fill_val = mode_series[0] if not mode_series.empty else "unknown"
                df[col] = df[col].fillna(fill_val)
                null_actions[col] = {"strategy": "mode", "value": str(fill_val), "nulls_filled": null_count}

        if null_actions:
            report.append(f"Handled nulls in {len(null_actions)} columns")

        # ── 9. Remove outliers (IQR method on numeric columns) ────────────────
        outlier_report = {}
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            Q1 = df[col].quantile(0.25)
            Q3 = df[col].quantile(0.75)
            IQR = Q3 - Q1
            if IQR == 0:
                continue
            lower = Q1 - 3.0 * IQR   # 3x IQR = extreme outliers only
            upper = Q3 + 3.0 * IQR
            outliers = ((df[col] < lower) | (df[col] > upper)).sum()
            if outliers > 0:
                # Cap (winsorize) instead of dropping — safer for datasets
                df[col] = df[col].clip(lower=lower, upper=upper)
                outlier_report[col] = {
                    "outliers_capped": int(outliers),
                    "lower_bound": round(float(lower), 4),
                    "upper_bound": round(float(upper), 4),
                }
        if outlier_report:
            report.append(f"Capped outliers in {len(outlier_report)} columns using IQR method")

        # ── 10. Remove high-cardinality ID-like columns ───────────────────────
        id_cols_removed = []
        for col in df.select_dtypes(include="object").columns:
            unique_ratio = df[col].nunique() / max(len(df), 1)
            if unique_ratio > 0.95 and len(df) > 50:
                df = df.drop(columns=[col])
                id_cols_removed.append(col)
        if id_cols_removed:
            report.append(f"Removed {len(id_cols_removed)} high-cardinality ID-like columns: {id_cols_removed}")

        # ── 11. Normalize / standardize numeric columns (Z-score) ─────────────
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        normalization_info = {}
        for col in numeric_cols:
            mean = float(df[col].mean())
            std  = float(df[col].std())
            if std > 0:
                df[f"{col}_scaled"] = ((df[col] - mean) / std).round(4)
                normalization_info[col] = {"mean": round(mean, 4), "std": round(std, 4)}
        if normalization_info:
            report.append(f"Added Z-score scaled version of {len(normalization_info)} numeric columns (suffix _scaled)")

        # ── 12. Encode categorical columns (label encoding) ───────────────────
        encoding_map = {}
        low_card_cats = [
            col for col in df.select_dtypes(include="object").columns
            if 2 <= df[col].nunique() <= 20
        ]
        for col in low_card_cats:
            categories = sorted(df[col].dropna().unique().tolist())
            mapping = {v: i for i, v in enumerate(categories)}
            df[f"{col}_encoded"] = df[col].map(mapping)
            encoding_map[col] = mapping
        if encoding_map:
            report.append(f"Label-encoded {len(encoding_map)} low-cardinality columns (suffix _encoded)")

        # ── 13. Fix negative values in columns that should be positive ─────────
        neg_fixes = {}
        for col in df.select_dtypes(include=[np.number]).columns:
            if col.endswith("_scaled") or col.endswith("_encoded"):
                continue
            neg_count = int((df[col] < 0).sum())
            if neg_count > 0:
                col_lower = col.lower()
                if any(kw in col_lower for kw in ["age", "price", "count", "amount", "salary", "revenue", "cost", "qty", "quantity"]):
                    df[col] = df[col].abs()
                    neg_fixes[col] = neg_count
        if neg_fixes:
            report.append(f"Fixed {len(neg_fixes)} columns with unexpected negative values: {list(neg_fixes.keys())}")

        # ── 14. Drop near-zero variance columns ───────────────────────────────
        low_var_cols = []
        for col in df.select_dtypes(include=[np.number]).columns:
            if col.endswith("_scaled") or col.endswith("_encoded"):
                continue
            if df[col].nunique() <= 1:
                df = df.drop(columns=[col])
                low_var_cols.append(col)
        if low_var_cols:
            report.append(f"Removed {len(low_var_cols)} zero-variance columns: {low_var_cols}")

        # ── Build final summary ───────────────────────────────────────────────
        return {
            "status":           "success",
            "original_rows":    original_shape[0],
            "cleaned_rows":     len(df),
            "original_cols":    original_shape[1],
            "final_cols":       len(df.columns),
            "actions":          report,
            "null_handling":    null_actions,
            "outlier_handling": outlier_report,
            "type_fixes":       type_fixes,
            "encoding_map":     encoding_map,
            "normalization":    normalization_info,
            "columns":          list(df.columns),
            "preview":          df.head(10).to_dict(orient="records"),
        }
"""
services/csv_service.py
Loads CSV from R2 or local file path — works both ways.
"""
import io
import os
import pandas as pd


class CSVService:

    @staticmethod
    def load_from_url(file_url: str) -> pd.DataFrame:
        """
        Load CSV from R2 (if R2 configured) or from local path.
        file_url is either an R2 URL or a local file path.
        """
        # Local file path
        if os.path.exists(file_url):
            return pd.read_csv(file_url)

        # R2 download
        if os.environ.get("R2_ACCOUNT_ID"):
            from services.r2_service import R2Service
            from config.settings import R2_BUCKET_NAME
            try:
                object_key = file_url.split(f"{R2_BUCKET_NAME}/")[-1]
                data = R2Service.download_to_memory(object_key)
                return pd.read_csv(io.BytesIO(data))
            except Exception as e:
                raise Exception(f"Could not load file from R2: {e}")

        raise Exception("File not found locally and R2 is not configured")

    @staticmethod
    def extract_metadata(df: pd.DataFrame) -> dict:
        null_counts = df.isnull().sum()
        return {
            "row_count":   int(len(df)),
            "col_count":   int(len(df.columns)),
            "columns":     list(df.columns),
            "dtypes":      {col: str(dt) for col, dt in df.dtypes.items()},
            "null_counts": {col: int(cnt) for col, cnt in null_counts.items()},
            "total_nulls": int(null_counts.sum()),
        }

    @staticmethod
    def build_suggestions(meta: dict) -> list:
        suggestions = []
        numeric_cols = [
            col for col, dt in meta["dtypes"].items()
            if "int" in dt or "float" in dt
        ]
        if meta["total_nulls"] > 0:
            suggestions.append("clean")
        if len(numeric_cols) >= 1:
            suggestions.append("visualize")
        if len(numeric_cols) >= 2:
            suggestions.append("engineer")
        return suggestions

    @staticmethod
    def validate_file(file) -> str | None:
        if not file or file.filename == "":
            return "No file provided"
        if not file.filename.lower().endswith(".csv"):
            return "Only CSV files are accepted"
        file.seek(0, 2)
        size = file.tell()
        file.seek(0)
        from config.settings import MAX_FILE_SIZE_MB
        if size > MAX_FILE_SIZE_MB * 1024 * 1024:
            return f"File too large. Max {MAX_FILE_SIZE_MB}MB"
        return None
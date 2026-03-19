import io
import pandas as pd
from services.r2_service import R2Service


class CSVService:

    @staticmethod
    def load_from_r2(object_key: str) -> pd.DataFrame:
        """Download CSV bytes from R2 and return a DataFrame."""
        data = R2Service.download_to_memory(object_key)
        return pd.read_csv(io.BytesIO(data))

    @staticmethod
    def extract_metadata(df: pd.DataFrame) -> dict:
        """Extract dataset summary for analysis."""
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
    def build_suggestions(meta: dict) -> list[str]:
        """
        Rule-based suggestion engine (no AI).
        IF null values > 0       → suggest "clean"
        IF numeric cols exist    → suggest "visualize"
        IF >= 2 numeric cols     → suggest "engineer"
        """
        suggestions = []
        dtypes = meta["dtypes"]

        numeric_cols = [
            col for col, dt in dtypes.items()
            if "int" in dt or "float" in dt
        ]

        if meta["total_nulls"] > 0:
            suggestions.append("clean")
        if len(numeric_cols) >= 1:
            suggestions.append("visualize")
        if len(numeric_cols) >= 2:
            suggestions.append("engineer")

        # Always show all three — just mark which are recommended
        return suggestions

    @staticmethod
    def validate_file(file) -> str | None:
        """Returns error string if invalid, else None."""
        if not file or file.filename == "":
            return "No file provided"
        if not file.filename.lower().endswith(".csv"):
            return "Only CSV files are accepted"
        # Check size (read + seek back)
        file.seek(0, 2)
        size = file.tell()
        file.seek(0)
        from config.settings import MAX_FILE_SIZE_MB
        if size > MAX_FILE_SIZE_MB * 1024 * 1024:
            return f"File too large. Maximum size is {MAX_FILE_SIZE_MB}MB"
        return None

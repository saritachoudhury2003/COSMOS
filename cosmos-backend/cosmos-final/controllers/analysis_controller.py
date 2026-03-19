from flask import request, jsonify
from models.file_model import FileModel, AnalysisModel
from services.csv_service import CSVService
from services.r2_service import R2Service
from modules.cleaning.cleaner import DataCleaner
from modules.visualization.visualizer import DataVisualizer
from modules.feature_engineering.engineer import FeatureEngineer
import io, pandas as pd


def _load_df(file_id: str, user_id: str):
    """Load DataFrame from R2 given a file_id. Returns (df, file_record, error_response)."""
    f = FileModel.get_by_id(file_id)
    if not f:
        return None, None, (jsonify({"error": "File not found"}), 404)
    if f["user_id"] != user_id:
        return None, None, (jsonify({"error": "Forbidden"}), 403)
    try:
        from config.settings import R2_BUCKET_NAME
        key = f["file_url"].split(f"{R2_BUCKET_NAME}/")[-1]
        df = CSVService.load_from_r2(key)
        return df, f, None
    except Exception as e:
        return None, None, (jsonify({"error": f"Could not load file: {str(e)}"}), 500)


class AnalysisController:

    @staticmethod
    def analyze(current_user: dict):
        """
        POST /analyze
        Body: { "file_id": "..." }
        Returns dataset metadata + rule-based suggestions.
        """
        data    = request.get_json(silent=True) or {}
        file_id = data.get("file_id")
        if not file_id:
            return jsonify({"error": "file_id is required"}), 400

        df, file_rec, err = _load_df(file_id, current_user["id"])
        if err: return err

        meta        = CSVService.extract_metadata(df)
        suggestions = CSVService.build_suggestions(meta)

        result = {
            "file_id":     file_id,
            "file_name":   file_rec["file_name"],
            "rows":        meta["row_count"],
            "columns":     meta["col_count"],
            "column_names":meta["columns"],
            "null_values": meta["null_counts"],
            "total_nulls": meta["total_nulls"],
            "dtypes":      meta["dtypes"],
            "suggestions": suggestions,
        }

        AnalysisModel.save(file_id, current_user["id"], "analyze", result)
        return jsonify(result), 200

    @staticmethod
    def clean(current_user: dict):
        """POST /clean — run data cleaning module."""
        data    = request.get_json(silent=True) or {}
        file_id = data.get("file_id")
        if not file_id:
            return jsonify({"error": "file_id is required"}), 400

        df, _, err = _load_df(file_id, current_user["id"])
        if err: return err

        result = DataCleaner.clean(df)
        AnalysisModel.save(file_id, current_user["id"], "clean", result)
        return jsonify({"action": "clean", "result": result}), 200

    @staticmethod
    def visualize(current_user: dict):
        """POST /visualize — run visualization module."""
        data    = request.get_json(silent=True) or {}
        file_id = data.get("file_id")
        if not file_id:
            return jsonify({"error": "file_id is required"}), 400

        df, _, err = _load_df(file_id, current_user["id"])
        if err: return err

        result = DataVisualizer.visualize(df)
        AnalysisModel.save(file_id, current_user["id"], "visualize", result)
        return jsonify({"action": "visualize", "result": result}), 200

    @staticmethod
    def engineer(current_user: dict):
        """POST /engineer — run feature engineering module."""
        data    = request.get_json(silent=True) or {}
        file_id = data.get("file_id")
        if not file_id:
            return jsonify({"error": "file_id is required"}), 400

        df, _, err = _load_df(file_id, current_user["id"])
        if err: return err

        result = FeatureEngineer.engineer(df)
        AnalysisModel.save(file_id, current_user["id"], "engineer", result)
        return jsonify({"action": "engineer", "result": result}), 200

    @staticmethod
    def history(file_id: str, current_user: dict):
        """GET /files/<file_id>/analyses — past analyses for a file."""
        f = FileModel.get_by_id(file_id)
        if not f:
            return jsonify({"error": "File not found"}), 404
        if f["user_id"] != current_user["id"]:
            return jsonify({"error": "Forbidden"}), 403
        analyses = AnalysisModel.get_by_file(file_id)
        return jsonify({"analyses": analyses}), 200

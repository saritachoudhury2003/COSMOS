"""
controllers/upload_controller.py
Tries R2 first — falls back to local storage if R2 is not configured.
This way uploads work immediately even without R2 keys.
"""
import os
from flask import request, jsonify
from services.csv_service import CSVService
from models.file_model import FileModel
from werkzeug.utils import secure_filename

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def _r2_configured() -> bool:
    return bool(
        os.environ.get("R2_ACCOUNT_ID") and
        os.environ.get("R2_ACCESS_KEY") and
        os.environ.get("R2_SECRET_KEY")
    )


class UploadController:

    @staticmethod
    def upload(current_user: dict):
        if "file" not in request.files:
            return jsonify({"error": "No file in request"}), 400

        file = request.files["file"]
        error = CSVService.validate_file(file)
        if error:
            return jsonify({"error": error}), 400

        file_size = 0

        if _r2_configured():
            # ── Upload to Cloudflare R2 ───────────────────────────────────────
            try:
                from services.r2_service import R2Service
                object_key, file_url, file_size = R2Service.upload(file, current_user["id"])
            except Exception as e:
                print(f"[R2] Upload error: {e}")
                return jsonify({"error": "File upload to R2 failed. Check your R2 credentials in .env"}), 500
        else:
            # ── Fallback: save locally ────────────────────────────────────────
            print("[Upload] R2 not configured — saving locally")
            user_dir = os.path.join(UPLOAD_FOLDER, current_user["id"])
            os.makedirs(user_dir, exist_ok=True)
            filename = secure_filename(file.filename)
            save_path = os.path.join(user_dir, filename)
            file.seek(0, 2); file_size = file.tell(); file.seek(0)
            file.save(save_path)
            # Use local path as the "URL" — csv_service will detect this
            file_url = save_path
            object_key = save_path

        # Load CSV to get shape
        try:
            import pandas as pd, io
            file.seek(0)
            df = pd.read_csv(io.BytesIO(file.read()))
            row_count = len(df)
            col_count = len(df.columns)
        except Exception:
            row_count = col_count = 0

        # Save metadata to SQLite
        file_id = FileModel.create(
            user_id=current_user["id"],
            file_name=file.filename,
            file_url=file_url,
            file_size=file_size,
            row_count=row_count,
            col_count=col_count,
        )

        return jsonify({
            "message":   "File uploaded successfully",
            "file_id":   file_id,
            "file_name": file.filename,
            "file_url":  file_url,
            "rows":      row_count,
            "columns":   col_count,
        }), 201

    @staticmethod
    def list_files(current_user: dict):
        files = FileModel.get_by_user(current_user["id"])
        return jsonify({"files": files}), 200

    @staticmethod
    def delete_file(file_id: str, current_user: dict):
        from models.file_model import FileModel as FM
        f = FM.get_by_id(file_id)
        if not f:
            return jsonify({"error": "File not found"}), 404
        if f["user_id"] != current_user["id"]:
            return jsonify({"error": "Forbidden"}), 403
        # Try to delete from R2 or local
        try:
            if _r2_configured():
                from services.r2_service import R2Service
                from config.settings import R2_BUCKET_NAME
                key = f["file_url"].split(f"{R2_BUCKET_NAME}/")[-1]
                R2Service.delete(key)
            else:
                if os.path.exists(f["file_url"]):
                    os.remove(f["file_url"])
        except Exception:
            pass
        FM.delete(file_id, current_user["id"])
        return jsonify({"message": "File deleted"}), 200
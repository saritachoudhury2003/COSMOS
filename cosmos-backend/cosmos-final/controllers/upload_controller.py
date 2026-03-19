from flask import request, jsonify
from services.r2_service import R2Service
from services.csv_service import CSVService
from models.file_model import FileModel
from models.user_model import UserModel


class UploadController:

    @staticmethod
    def upload(current_user: dict):
        """POST /upload — validate, upload to R2, save metadata, return file info."""
        if "file" not in request.files:
            return jsonify({"error": "No file in request"}), 400

        file = request.files["file"]
        error = CSVService.validate_file(file)
        if error:
            return jsonify({"error": error}), 400

        # Upload to Cloudflare R2
        try:
            object_key, file_url, file_size = R2Service.upload(file, current_user["id"])
        except Exception as e:
            print(f"[R2] Upload error: {e}")
            return jsonify({"error": "File upload failed"}), 500

        # Load CSV to get shape
        try:
            df = CSVService.load_from_r2(object_key)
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
        """GET /files — list all files uploaded by the user."""
        files = FileModel.get_by_user(current_user["id"])
        return jsonify({"files": files}), 200

    @staticmethod
    def delete_file(file_id: str, current_user: dict):
        """DELETE /files/<file_id>"""
        f = FileModel.get_by_id(file_id)
        if not f:
            return jsonify({"error": "File not found"}), 404
        if f["user_id"] != current_user["id"]:
            return jsonify({"error": "Forbidden"}), 403
        # Delete from R2 — extract object_key from URL
        try:
            from config.settings import R2_BUCKET_NAME
            key = f["file_url"].split(f"{R2_BUCKET_NAME}/")[-1]
            R2Service.delete(key)
        except Exception:
            pass   # best-effort R2 delete
        FileModel.delete(file_id, current_user["id"])
        return jsonify({"message": "File deleted"}), 200

from flask import Blueprint
from controllers.upload_controller import UploadController
from services.auth_service import require_auth
from middleware.rate_limiter import rate_limit

upload_bp = Blueprint("upload", __name__)

@upload_bp.route("/upload", methods=["POST"])
@require_auth
@rate_limit
def upload(current_user):
    return UploadController.upload(current_user)

@upload_bp.route("/files", methods=["GET"])
@require_auth
def list_files(current_user):
    return UploadController.list_files(current_user)

@upload_bp.route("/files/<file_id>", methods=["DELETE"])
@require_auth
def delete_file(file_id, current_user):
    return UploadController.delete_file(file_id, current_user)

from flask import Blueprint
from controllers.analysis_controller import AnalysisController
from services.auth_service import require_auth
from middleware.rate_limiter import rate_limit

analysis_bp = Blueprint("analysis", __name__)

@analysis_bp.route("/analyze", methods=["POST"])
@require_auth
@rate_limit
def analyze(current_user):
    return AnalysisController.analyze(current_user)

@analysis_bp.route("/clean", methods=["POST"])
@require_auth
@rate_limit
def clean(current_user):
    return AnalysisController.clean(current_user)

@analysis_bp.route("/visualize", methods=["POST"])
@require_auth
@rate_limit
def visualize(current_user):
    return AnalysisController.visualize(current_user)

@analysis_bp.route("/engineer", methods=["POST"])
@require_auth
@rate_limit
def engineer(current_user):
    return AnalysisController.engineer(current_user)

@analysis_bp.route("/files/<file_id>/analyses", methods=["GET"])
@require_auth
def history(file_id, current_user):
    return AnalysisController.history(file_id, current_user)

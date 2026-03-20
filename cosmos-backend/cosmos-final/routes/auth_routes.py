from flask import Blueprint
from controllers.auth_controller import AuthController
from services.auth_service import require_auth
from middleware.rate_limiter import rate_limit

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

@auth_bp.route("/signup", methods=["POST"])
@rate_limit
def signup():
    return AuthController.signup()

@auth_bp.route("/login", methods=["POST"])
@rate_limit
def login():
    return AuthController.login()

@auth_bp.route("/logout", methods=["POST"])
def logout():
    return AuthController.logout()

@auth_bp.route("/me", methods=["GET"])
@require_auth
def me(current_user):
    return AuthController.me(current_user)

@auth_bp.route("/profile", methods=["PUT"])
@require_auth
def update_profile(current_user):
    return AuthController.update_profile(current_user)

@auth_bp.route("/change-password", methods=["POST"])
@require_auth
def change_password(current_user):
    return AuthController.change_password(current_user)
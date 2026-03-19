import os, requests, uuid
from flask import request, session, jsonify
from functools import wraps
from models.user_model import UserModel

BETTER_AUTH_URL = os.environ.get("BETTER_AUTH_URL", "http://localhost:3000")

SESSION_KEY = "cosmos_user_id"


class AuthService:

    # ── Flask session (email/password users) ─────────────────────────────────

    @staticmethod
    def login_user(user_id: str):
        """Write user_id into server-side Flask session."""
        session[SESSION_KEY] = user_id
        session.permanent = True

    @staticmethod
    def logout_user():
        session.pop(SESSION_KEY, None)

    @staticmethod
    def get_session_user() -> dict | None:
        """Get current user from Flask session."""
        user_id = session.get(SESSION_KEY)
        if user_id:
            return UserModel.get_by_id(user_id)
        return None

    # ── Better Auth (Google / social login users) ────────────────────────────

    @staticmethod
    def verify_better_auth_session(token: str) -> dict | None:
        """Call Next.js Better Auth to verify session token."""
        try:
            resp = requests.get(
                f"{BETTER_AUTH_URL}/api/auth/get-session",
                headers={"Cookie": f"better-auth.session_token={token}"},
                timeout=5,
            )
            if resp.status_code == 200:
                return resp.json().get("user")
        except Exception as e:
            print(f"[AuthService] BetterAuth error: {e}")
        return None

    @staticmethod
    def get_better_auth_token() -> str | None:
        token = request.cookies.get("better-auth.session_token")
        if token: return token
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "): return auth.split(" ", 1)[1]
        return None


def require_auth(f):
    """
    Decorator — tries Flask session first, then Better Auth token.
    Injects current_user into the route.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        # 1. Flask session (email/password)
        user = AuthService.get_session_user()

        # 2. Better Auth token (Google/social)
        if not user:
            token = AuthService.get_better_auth_token()
            if token:
                user = AuthService.verify_better_auth_session(token)

        if not user:
            return jsonify({"error": "Unauthorized"}), 401

        return f(*args, current_user=user, **kwargs)
    return decorated

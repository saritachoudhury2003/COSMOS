import re
from flask import request, jsonify
from models.user_model import UserModel
from services.auth_service import AuthService


EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

class AuthController:

    @staticmethod
    def signup():
        data = request.get_json(silent=True) or {}
        email    = str(data.get("email", "")).strip()
        password = str(data.get("password", ""))
        name     = str(data.get("name", "")).strip()

        # Validation
        if not email or not EMAIL_RE.match(email):
            return jsonify({"error": "Valid email is required"}), 400
        if len(password) < 8:
            return jsonify({"error": "Password must be at least 8 characters"}), 400

        user = UserModel.create(email, password, name or None)
        if not user:
            return jsonify({"error": "Email already registered"}), 409

        AuthService.login_user(user["id"])
        return jsonify({"message": "Account created", "user": UserModel.safe(user)}), 201

    @staticmethod
    def login():
        data = request.get_json(silent=True) or {}
        email    = str(data.get("email", "")).strip()
        password = str(data.get("password", ""))

        if not email or not password:
            return jsonify({"error": "Email and password are required"}), 400

        user = UserModel.get_by_email(email)
        if not user or not UserModel.verify_password(password, user["password_hash"]):
            return jsonify({"error": "Invalid email or password"}), 401

        AuthService.login_user(user["id"])
        return jsonify({"message": "Logged in", "user": UserModel.safe(user)}), 200

    @staticmethod
    def logout():
        AuthService.logout_user()
        return jsonify({"message": "Logged out"}), 200

    @staticmethod
    def me(current_user):
        return jsonify({"user": UserModel.safe(current_user)}), 200

import re
from flask import request, jsonify
from models.user_model import UserModel
from services.auth_service import AuthService
from config.database import get_db
from datetime import datetime


EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class AuthController:

    @staticmethod
    def signup():
        data     = request.get_json(silent=True) or {}
        email    = str(data.get("email", "")).strip()
        password = str(data.get("password", ""))
        name     = str(data.get("name", "")).strip()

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
        data     = request.get_json(silent=True) or {}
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

    @staticmethod
    def update_profile(current_user):
        data  = request.get_json(silent=True) or {}
        name  = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip()

        if not email or not EMAIL_RE.match(email):
            return jsonify({"error": "Valid email is required"}), 400
        if not name:
            return jsonify({"error": "Name is required"}), 400

        conn = get_db()
        try:
            conn.execute(
                "UPDATE users SET name = ?, email = ?, updated_at = ? WHERE id = ?",
                (name, email.lower(), datetime.utcnow(), current_user["id"])
            )
            conn.commit()
        except Exception:
            return jsonify({"error": "Email already in use by another account"}), 409
        finally:
            conn.close()

        return jsonify({
            "message": "Profile updated",
            "user": {
                "id":    current_user["id"],
                "name":  name,
                "email": email.lower(),
            }
        }), 200

    @staticmethod
    def change_password(current_user):
        data             = request.get_json(silent=True) or {}
        current_password = str(data.get("current_password", ""))
        new_password     = str(data.get("new_password", ""))

        if not current_password or not new_password:
            return jsonify({"error": "Both current and new password are required"}), 400
        if len(new_password) < 8:
            return jsonify({"error": "New password must be at least 8 characters"}), 400

        # Get full user row including password_hash
        user = UserModel.get_by_email(current_user["email"])
        if not user or not UserModel.verify_password(current_password, user["password_hash"]):
            return jsonify({"error": "Current password is incorrect"}), 401

        import bcrypt
        new_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt()).decode()

        conn = get_db()
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (new_hash, datetime.utcnow(), current_user["id"])
        )
        conn.commit()
        conn.close()

        return jsonify({"message": "Password updated successfully"}), 200
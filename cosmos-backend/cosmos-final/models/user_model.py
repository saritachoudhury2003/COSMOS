import uuid
import bcrypt
from config.database import get_db
from datetime import datetime


class UserModel:

    @staticmethod
    def create(email: str, password: str, name: str = None) -> dict | None:
        """Hash password and insert new user. Returns user dict or None if email exists."""
        user_id = str(uuid.uuid4())
        password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        conn = get_db()
        try:
            conn.execute(
                "INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)",
                (user_id, email.lower().strip(), password_hash, name)
            )
            conn.commit()
            return UserModel.get_by_id(user_id)
        except Exception:
            return None   # email already exists
        finally:
            conn.close()

    @staticmethod
    def get_by_id(user_id: str) -> dict | None:
        conn = get_db()
        row = conn.execute("SELECT id, email, name, created_at FROM users WHERE id = ?", (user_id,)).fetchone()
        conn.close()
        return dict(row) if row else None

    @staticmethod
    def get_by_email(email: str) -> dict | None:
        """Returns full row including password_hash (used for login verification)."""
        conn = get_db()
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email.lower().strip(),)).fetchone()
        conn.close()
        return dict(row) if row else None

    @staticmethod
    def verify_password(plain: str, hashed: str) -> bool:
        return bcrypt.checkpw(plain.encode(), hashed.encode())

    @staticmethod
    def safe(user: dict) -> dict:
        """Strip password_hash before returning to client."""
        return {k: v for k, v in user.items() if k != "password_hash"}

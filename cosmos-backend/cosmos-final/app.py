import os
from datetime import timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from config.database import init_db
from config.settings import SECRET_KEY, FRONTEND_URL, MAX_FILE_SIZE_MB
from routes.auth_routes import auth_bp
from routes.upload_routes import upload_bp
from routes.analysis_routes import analysis_bp
from dotenv import load_dotenv

load_dotenv()


def create_app():
    app = Flask(__name__)

    # ── Security config ───────────────────────────────────────────────────────
    app.config["SECRET_KEY"]              = SECRET_KEY
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SECURE"]   = os.environ.get("FLASK_ENV") == "production"
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=7)
    app.config["MAX_CONTENT_LENGTH"]      = MAX_FILE_SIZE_MB * 1024 * 1024

    # ── CORS — only allow frontend domain ────────────────────────────────────
    CORS(app,
         supports_credentials=True,
         origins=[FRONTEND_URL],
         allow_headers=["Content-Type", "Authorization"],
         methods=["GET", "POST", "DELETE", "OPTIONS"],
    )

    # ── Init database ─────────────────────────────────────────────────────────
    init_db()

    # ── Register blueprints ───────────────────────────────────────────────────
    app.register_blueprint(auth_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(analysis_bp)

    # ── Health check ──────────────────────────────────────────────────────────
    @app.route("/")
    def health():
        return jsonify({"status": "ok", "app": "COSMOS Backend 🚀"})

    # ── Error handlers — never expose stack traces ────────────────────────────
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad request"}), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({"error": "Unauthorized"}), 401

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({"error": "Forbidden"}), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not found"}), 404

    @app.errorhandler(413)
    def too_large(e):
        return jsonify({"error": f"File too large. Max {MAX_FILE_SIZE_MB}MB"}), 413

    @app.errorhandler(429)
    def rate_limited(e):
        return jsonify({"error": "Too many requests"}), 429

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=os.environ.get("FLASK_ENV") == "development", port=5000)

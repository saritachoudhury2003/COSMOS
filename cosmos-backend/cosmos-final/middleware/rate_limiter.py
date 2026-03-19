import time
from functools import wraps
from flask import request, jsonify
from config.database import get_db
from config.settings import RATE_LIMIT_WINDOW, RATE_LIMIT_MAX


def _get_client_key() -> str:
    """Use user_id from session if available, else IP address."""
    from flask import session
    user_id = session.get("cosmos_user_id")
    if user_id:
        return f"user:{user_id}"
    return f"ip:{request.remote_addr}"


def rate_limit(f):
    """Sliding-window rate limiter stored in SQLite."""
    @wraps(f)
    def decorated(*args, **kwargs):
        key = _get_client_key()
        now = time.time()
        conn = get_db()

        row = conn.execute(
            "SELECT count, window_start FROM rate_limits WHERE key = ?", (key,)
        ).fetchone()

        if row:
            count, window_start = row["count"], float(row["window_start"])
            if now - window_start < RATE_LIMIT_WINDOW:
                if count >= RATE_LIMIT_MAX:
                    conn.close()
                    return jsonify({
                        "error": f"Rate limit exceeded. Try again in {int(RATE_LIMIT_WINDOW - (now - window_start))}s"
                    }), 429
                conn.execute(
                    "UPDATE rate_limits SET count = count + 1 WHERE key = ?", (key,)
                )
            else:
                # New window
                conn.execute(
                    "UPDATE rate_limits SET count = 1, window_start = ? WHERE key = ?",
                    (now, key)
                )
        else:
            conn.execute(
                "INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)",
                (key, now)
            )

        conn.commit()
        conn.close()
        return f(*args, **kwargs)
    return decorated

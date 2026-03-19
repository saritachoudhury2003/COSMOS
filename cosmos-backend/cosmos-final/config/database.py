import sqlite3, os

DB_PATH = os.environ.get("DATABASE_URL", "cosmos.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()

    # Users table
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id        TEXT PRIMARY KEY,
            email     TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name      TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Files / upload metadata table
    c.execute("""
        CREATE TABLE IF NOT EXISTS files (
            id         TEXT PRIMARY KEY,
            user_id    TEXT NOT NULL,
            file_name  TEXT NOT NULL,
            file_url   TEXT NOT NULL,
            file_size  INTEGER,
            row_count  INTEGER,
            col_count  INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    """)

    # Analysis results table
    c.execute("""
        CREATE TABLE IF NOT EXISTS analyses (
            id            TEXT PRIMARY KEY,
            file_id       TEXT NOT NULL,
            user_id       TEXT NOT NULL,
            action        TEXT,
            result        TEXT,
            created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
        )
    """)

    # Rate limiting table
    c.execute("""
        CREATE TABLE IF NOT EXISTS rate_limits (
            key        TEXT PRIMARY KEY,
            count      INTEGER DEFAULT 0,
            window_start DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()
    print("[DB] Initialized successfully")

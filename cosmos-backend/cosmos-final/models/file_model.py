import uuid, json
from config.database import get_db
from datetime import datetime


class FileModel:

    @staticmethod
    def create(user_id: str, file_name: str, file_url: str,
               file_size: int, row_count: int = 0, col_count: int = 0) -> str:
        file_id = str(uuid.uuid4())
        conn = get_db()
        conn.execute("""
            INSERT INTO files (id, user_id, file_name, file_url, file_size, row_count, col_count)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (file_id, user_id, file_name, file_url, file_size, row_count, col_count))
        conn.commit()
        conn.close()
        return file_id

    @staticmethod
    def get_by_id(file_id: str) -> dict | None:
        conn = get_db()
        row = conn.execute("SELECT * FROM files WHERE id = ?", (file_id,)).fetchone()
        conn.close()
        return dict(row) if row else None

    @staticmethod
    def get_by_user(user_id: str) -> list:
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM files WHERE user_id = ? ORDER BY created_at DESC", (user_id,)
        ).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    @staticmethod
    def delete(file_id: str, user_id: str):
        conn = get_db()
        conn.execute("DELETE FROM files WHERE id = ? AND user_id = ?", (file_id, user_id))
        conn.commit()
        conn.close()


class AnalysisModel:

    @staticmethod
    def save(file_id: str, user_id: str, action: str, result: dict) -> str:
        analysis_id = str(uuid.uuid4())
        conn = get_db()
        conn.execute("""
            INSERT INTO analyses (id, file_id, user_id, action, result)
            VALUES (?, ?, ?, ?, ?)
        """, (analysis_id, file_id, user_id, action, json.dumps(result)))
        conn.commit()
        conn.close()
        return analysis_id

    @staticmethod
    def get_by_file(file_id: str) -> list:
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM analyses WHERE file_id = ? ORDER BY created_at DESC", (file_id,)
        ).fetchall()
        conn.close()
        result = []
        for r in rows:
            a = dict(r)
            if a.get("result"):
                a["result"] = json.loads(a["result"])
            result.append(a)
        return result

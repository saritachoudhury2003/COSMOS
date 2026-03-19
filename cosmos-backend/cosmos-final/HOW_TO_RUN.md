# HOW TO RUN COSMOS BACKEND

## STEP 1 — Make sure Python is installed
Open terminal and check:
```
python --version
```
You need Python 3.10 or higher.

---

## STEP 2 — Go into the backend folder
```
cd backend
```

---

## STEP 3 — Create a virtual environment
```
python -m venv venv
```

Activate it:

Windows:
```
venv\Scripts\activate
```

Mac / Linux:
```
source venv/bin/activate
```

You will see `(venv)` appear in your terminal. That means it worked.

---

## STEP 4 — Install all packages
```
pip install -r requirements.txt
```

---

## STEP 5 — Fill in your .env file
Open the `.env` file and fill in:

- `SECRET_KEY` — run this to generate one:
  ```
  python -c "import secrets; print(secrets.token_hex(32))"
  ```
  Copy the output and paste it.

- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY`, `R2_SECRET_KEY`, `R2_BUCKET_NAME`
  → Get from: Cloudflare Dashboard → R2 → Manage R2 API Tokens

- `FRONTEND_URL` and `BETTER_AUTH_URL`
  → Both should be: `http://localhost:3000`

---

## STEP 6 — Run the server
```
python app.py
```

You will see:
```
[DB] Initialized successfully
 * Running on http://127.0.0.1:5000
```

---

## STEP 7 — Test it is working
Open your browser and go to:
```
http://localhost:5000
```

You should see:
```json
{"status": "ok", "app": "COSMOS Backend 🚀"}
```

---

## ALL AVAILABLE API ROUTES

| Method | URL                         | What it does               |
|--------|-----------------------------|----------------------------|
| POST   | /auth/signup                | Create account             |
| POST   | /auth/login                 | Login                      |
| POST   | /auth/logout                | Logout                     |
| GET    | /auth/me                    | Get current user           |
| POST   | /upload                     | Upload CSV file            |
| GET    | /files                      | List your uploaded files   |
| DELETE | /files/<file_id>            | Delete a file              |
| POST   | /analyze                    | Analyze dataset            |
| POST   | /clean                      | Clean data                 |
| POST   | /visualize                  | Visualize data             |
| POST   | /engineer                   | Feature engineering        |
| GET    | /files/<file_id>/analyses   | View past analyses         |

---

## IF YOU GET AN ERROR

"ModuleNotFoundError" → you forgot to activate venv or run pip install
"Address already in use" → another app is on port 5000, run: python app.py --port 5001
"No module named bcrypt" → run: pip install bcrypt

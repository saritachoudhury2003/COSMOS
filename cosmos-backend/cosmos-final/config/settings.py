import os
from dotenv import load_dotenv
load_dotenv()

# App
SECRET_KEY         = os.environ.get("SECRET_KEY", "change-me-in-production")
DEBUG              = os.environ.get("FLASK_ENV", "development") == "development"
MAX_FILE_SIZE_MB   = int(os.environ.get("MAX_FILE_SIZE_MB", 10))
ALLOWED_EXTENSIONS = {"csv"}

# Database
DATABASE_URL       = os.environ.get("DATABASE_URL", "cosmos.db")

# Better Auth (Next.js)
BETTER_AUTH_URL    = os.environ.get("BETTER_AUTH_URL", "http://localhost:3000")
FRONTEND_URL       = os.environ.get("FRONTEND_URL", "http://localhost:3000")

# Cloudflare R2
R2_ACCOUNT_ID      = os.environ.get("R2_ACCOUNT_ID", "")
R2_ACCESS_KEY      = os.environ.get("R2_ACCESS_KEY", "")
R2_SECRET_KEY      = os.environ.get("R2_SECRET_KEY", "")
R2_BUCKET_NAME     = os.environ.get("R2_BUCKET_NAME", "cosmos-uploads")
R2_PUBLIC_URL      = os.environ.get("R2_PUBLIC_URL", "")   # optional public domain

# Rate limiting
RATE_LIMIT_WINDOW  = 60    # seconds
RATE_LIMIT_MAX     = 30    # requests per window

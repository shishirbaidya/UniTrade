from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    database_url: str = "postgresql+psycopg://localhost:5432/unitrade"
    secret_key: str = "dev-secret-change-me"
    email_domain: str = "northsouth.edu"
    upload_dir: str = str(BACKEND_DIR / "uploads")
    max_photo_mb: int = 5
    max_photos: int = 5
    app_base_url: str = "http://localhost:5173"
    google_client_id: str = ""
    google_email_domain: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_use_tls: bool = True


settings = Settings()

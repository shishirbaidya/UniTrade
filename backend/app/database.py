from threading import Lock

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings


class Database:
    _instance = None
    _lock = Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        # __init__ runs on every Database() call, so guard initialization as well.
        with self._lock:
            if getattr(self, "_initialized", False):
                return
            self.engine = create_engine(settings.database_url, pool_pre_ping=True)
            self.SessionLocal = sessionmaker(bind=self.engine, expire_on_commit=False)
            self._initialized = True


database = Database()
engine = database.engine
SessionLocal = database.SessionLocal


class Base(DeclarativeBase):
    pass


def ensure_schema() -> None:
    from sqlalchemy import text

    with engine.begin() as conn:
        conn.execute(text(
            "ALTER TABLE account ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'password'"
        ))
        conn.execute(text(
            "ALTER TABLE account ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)"
        ))


def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

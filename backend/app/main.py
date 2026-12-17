from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import models  # noqa: F401
from .config import settings
from .database import Base, SessionLocal, engine, ensure_schema
from .errors import DomainError
from .routers import admin, auth, community, listings, notifications, requests
from .seed import seed_if_empty

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    ensure_schema()
    with SessionLocal() as db:
        seed_if_empty(db)
    yield


app = FastAPI(title="UniTrade API", lifespan=lifespan)

for r in (auth.router, listings.router, requests.router, community.router, admin.router, notifications.router):
    app.include_router(r)

app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.exception_handler(StarletteHTTPException)
async def http_error(_: Request, e: StarletteHTTPException):
    return JSONResponse({"error": str(e.detail)}, status_code=e.status_code)


@app.exception_handler(DomainError)
async def rule_error(_: Request, e: DomainError):
    return JSONResponse({"error": str(e)}, status_code=409)


@app.exception_handler(RequestValidationError)
async def invalid_input(_: Request, e: RequestValidationError):
    first = e.errors()[0]
    field = ".".join(str(p) for p in first["loc"] if p not in ("body", "query", "form"))
    return JSONResponse({"error": f"{field}: {first['msg']}"}, status_code=400)

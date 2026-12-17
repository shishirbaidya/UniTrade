import secrets
from dataclasses import dataclass
from typing import Protocol, Union

from fastapi import HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..mailer import send_welcome
from ..models import Account, Role
from ..security import create_token, hash_password, verify_password


@dataclass(frozen=True)
class PasswordProof:
    email: str
    password: str


@dataclass(frozen=True)
class GoogleProof:
    credential: str


AuthProof = Union[PasswordProof, GoogleProof]


@dataclass(frozen=True)
class GoogleProfile:
    email: str
    display_name: str
    avatar_url: str | None


class GoogleIdentityAdapter:
    def to_profile(self, credential: str) -> GoogleProfile:
        client_id = settings.google_client_id.strip()
        if not client_id:
            raise HTTPException(503, "Google sign-in is not configured yet")
        try:
            info = id_token.verify_oauth2_token(credential, google_requests.Request(), client_id)
        except Exception:
            raise HTTPException(401, "Google sign-in could not be verified")

        email = str(info.get("email") or "").strip().lower()
        if not email or not info.get("email_verified"):
            raise HTTPException(401, "Google has not verified this email")
        domain = settings.google_email_domain.strip().lower()
        if domain and not email.endswith("@" + domain):
            raise HTTPException(400, f"Use your @{domain} Google account")

        picture = info.get("picture")
        avatar = picture[:500] if isinstance(picture, str) else None
        name = str(info.get("name") or email.split("@")[0]).strip()[:100] or "Student"
        return GoogleProfile(email=email, display_name=name, avatar_url=avatar)


class AuthStrategy(Protocol):
    def authenticate(self, db: Session, proof: AuthProof) -> tuple[str, Account]: ...


class AuthContext:
    def __init__(self, strategy: AuthStrategy):
        self._strategy = strategy

    def authenticate(self, db: Session, proof: AuthProof) -> tuple[str, Account]:
        return self._strategy.authenticate(db, proof)


class PasswordAuthStrategy:
    def authenticate(self, db: Session, proof: AuthProof) -> tuple[str, Account]:
        if not isinstance(proof, PasswordProof):
            raise HTTPException(400, "This sign-in expects an email and password")
        account = db.scalar(select(Account).where(Account.university_email == proof.email.strip().lower()))
        if account is not None and account.auth_provider == "google":
            raise HTTPException(401, "This account uses Google. Continue with Google instead.")
        if account is None or not verify_password(proof.password, account.password_hash):
            raise HTTPException(401, "Wrong email or password")
        return create_token(account.id), account


class GoogleAuthStrategy:
    def __init__(self, adapter: GoogleIdentityAdapter | None = None):
        self._adapter = adapter or GoogleIdentityAdapter()

    def authenticate(self, db: Session, proof: AuthProof) -> tuple[str, Account]:
        if not isinstance(proof, GoogleProof):
            raise HTTPException(400, "This sign-in expects a Google credential")
        profile = self._adapter.to_profile(proof.credential)
        account = db.scalar(select(Account).where(Account.university_email == profile.email))
        if account is None:
            account = Account(
                university_email=profile.email,
                password_hash=hash_password(secrets.token_urlsafe(24)),
                display_name=profile.display_name,
                role=Role.STUDENT,
                email_verified=True,
                auth_provider="google",
                avatar_url=profile.avatar_url,
            )
            db.add(account)
            db.commit()
            db.refresh(account)
            send_welcome(account.university_email, account.display_name)
        else:
            account.email_verified = True
            if profile.avatar_url:
                account.avatar_url = profile.avatar_url
            db.commit()
            db.refresh(account)
        return create_token(account.id), account

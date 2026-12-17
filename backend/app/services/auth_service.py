from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..mailer import send_welcome
from ..models import Account, Role
from ..security import hash_password
from .auth_strategy import AuthContext, GoogleAuthStrategy, GoogleProof, PasswordAuthStrategy, PasswordProof


def create_account(db: Session, email: str, password: str, display_name: str,
                   role: Role = Role.STUDENT, verified: bool = True, notify: bool = False) -> Account:
    email = email.strip().lower()
    if not email.endswith("@" + settings.email_domain):
        raise HTTPException(400, f"Use your @{settings.email_domain} university email")
    if db.scalar(select(Account).where(Account.university_email == email)):
        raise HTTPException(409, "This email is already registered")
    account = Account(
        university_email=email,
        password_hash=hash_password(password),
        display_name=display_name.strip(),
        role=role,
        email_verified=verified,
        verification_token=None,
        auth_provider="password",
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    if notify:
        send_welcome(account.university_email, account.display_name)
    return account


def login(db: Session, email: str, password: str) -> tuple[str, Account]:
    return AuthContext(PasswordAuthStrategy()).authenticate(db, PasswordProof(email, password))


def login_with_google(db: Session, credential: str) -> tuple[str, Account]:
    return AuthContext(GoogleAuthStrategy()).authenticate(db, GoogleProof(credential))


def rename(db: Session, account: Account, display_name: str) -> Account:
    account.display_name = display_name.strip()
    db.commit()
    db.refresh(account)
    return account

import logging
import smtplib
import threading
from email.message import EmailMessage

from .config import settings
from .models import NotificationType

log = logging.getLogger("unitrade.mail")

_SUBJECTS = {
    NotificationType.PURCHASE_REQUEST: "New purchase request",
    NotificationType.REQUEST_ACCEPTED: "Your request was accepted",
    NotificationType.REQUEST_DECLINED: "Your request was declined",
    NotificationType.REQUEST_CLOSED: "Your request was closed",
    NotificationType.SALE_COMPLETED: "Sale marked complete",
    NotificationType.MESSAGE_RECEIVED: "New message",
    NotificationType.REPORT_RECEIVED: "New listing report",
    NotificationType.REPORT_REVIEWED: "Your report was reviewed",
}


def email_configured() -> bool:
    return bool(settings.smtp_host.strip() and settings.smtp_from.strip() and settings.smtp_password.strip())


def send_email(to: str, subject: str, text: str) -> None:
    if not email_configured():
        log.warning("Email not sent (set SMTP_HOST and SMTP_FROM). To=%s Subject=%s\n%s", to, subject, text)
        return

    def _send() -> None:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.smtp_from
            msg["To"] = to
            msg.set_content(text)
            with smtplib.SMTP(settings.smtp_host.strip(), settings.smtp_port, timeout=20) as smtp:
                smtp.ehlo()
                if settings.smtp_use_tls:
                    smtp.starttls()
                    smtp.ehlo()
                user = settings.smtp_user.strip()
                if user:
                    smtp.login(user, settings.smtp_password.strip())
                smtp.send_message(msg)
        except Exception:
            log.exception("Could not send email to %s", to)

    threading.Thread(target=_send, name="unitrade-mail", daemon=True).start()


def send_notification(email: str, name: str, event) -> None:
    title = _SUBJECTS.get(event.event_type, "Update")
    url = settings.app_base_url.rstrip("/") + event.link
    text = (
        f"Hi {name},\n\n"
        f"{event.message}\n\n"
        f"Open it in UniTrade:\n{url}\n\n"
        "— UniTrade"
    )
    send_email(email, f"UniTrade — {title}", text)


def send_welcome(email: str, name: str) -> None:
    url = settings.app_base_url.rstrip("/")
    text = (
        f"Hi {name},\n\n"
        "Your UniTrade account is ready. Browse what other students are selling, "
        "or list something of your own. You will get an email when someone requests "
        "your item, and when a seller accepts your request.\n\n"
        f"Open UniTrade:\n{url}\n\n"
        "— UniTrade"
    )
    send_email(email, "UniTrade — Welcome", text)

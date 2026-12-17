from dataclasses import dataclass
from threading import RLock
from typing import Protocol

from sqlalchemy.orm import Session

from .mailer import send_notification
from .models import Account, Notification, NotificationType


@dataclass(frozen=True)
class NotificationEvent:
    account_id: int
    event_type: NotificationType
    message: str
    link: str


class Observer(Protocol):
    def update(self, db: Session, event: NotificationEvent) -> None: ...


class Subject:
    def __init__(self):
        self._observers: list[Observer] = []
        self._lock = RLock()

    def subscribe(self, observer: Observer) -> None:
        with self._lock:
            if observer not in self._observers:
                self._observers.append(observer)

    def unsubscribe(self, observer: Observer) -> None:
        with self._lock:
            if observer in self._observers:
                self._observers.remove(observer)

    def notify(self, db: Session, event: NotificationEvent) -> None:
        with self._lock:
            observers = tuple(self._observers)
        for observer in observers:
            observer.update(db, event)


class InAppNotificationObserver:
    def update(self, db: Session, event: NotificationEvent) -> None:
        db.add(Notification(
            account_id=event.account_id,
            event_type=event.event_type,
            message=event.message,
            link=event.link,
        ))


class EmailNotificationObserver:
    _emailed = {NotificationType.PURCHASE_REQUEST, NotificationType.REQUEST_ACCEPTED}

    def update(self, db: Session, event: NotificationEvent) -> None:
        if event.event_type not in self._emailed:
            return
        account = db.get(Account, event.account_id)
        if account is None:
            return
        send_notification(account.university_email, account.display_name, event)


marketplace_events = Subject()
marketplace_events.subscribe(InAppNotificationObserver())
marketplace_events.subscribe(EmailNotificationObserver())

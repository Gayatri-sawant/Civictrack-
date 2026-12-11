from typing import List

from sqlalchemy.orm import Session

from backend.app.models.notifications import Notification
from backend.app.models.user import User


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    commit: bool = False
) -> Notification:
    """Create an in-app notification, optionally committing immediately."""
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        is_read=False
    )
    db.add(notification)

    if commit:
        try:
            db.commit()
            db.refresh(notification)
        except Exception:
            db.rollback()
            raise

    return notification


def list_user_notifications(
    db: Session,
    user_id: int,
    unread_only: bool = False,
    limit: int = 50,
    offset: int = 0
) -> List[Notification]:
    """Return notifications belonging to the specified user."""
    query = db.query(Notification).filter(Notification.user_id == user_id)

    if unread_only:
        query = query.filter(Notification.is_read == False)

    return (
        query.order_by(Notification.created_at.desc(), Notification.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def get_unread_notification_count(db: Session, user_id: int) -> int:
    """Count unread notifications for a user."""
    return (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        )
        .count()
    )


def mark_notification_as_read(
    db: Session,
    notification_id: int,
    current_user: User
) -> Notification:
    """Mark a single notification as read after validating ownership."""
    notification = (
        db.query(Notification)
        .filter(Notification.id == notification_id)
        .first()
    )

    if not notification:
        raise LookupError("Notification not found.")

    if notification.user_id != current_user.id:
        raise PermissionError("You are not authorized to modify this notification.")

    if not notification.is_read:
        notification.is_read = True
        try:
            db.commit()
            db.refresh(notification)
        except Exception:
            db.rollback()
            raise

    return notification


def mark_all_notifications_as_read(db: Session, current_user: User) -> int:
    """Mark all unread notifications for the current user as read."""
    try:
        updated = (
            db.query(Notification)
            .filter(
                Notification.user_id == current_user.id,
                Notification.is_read == False
            )
            .update({Notification.is_read: True}, synchronize_session=False)
        )
        db.commit()
        return updated
    except Exception:
        db.rollback()
        raise

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone

from database import get_db
from models.user_model import User
from schemas.user_schema import UserResponse, UserListResponse, UserStatusResponse
from routers.auth import get_current_user
from utils.redis_client import redis_client

import logging
logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Lấy thông tin người dùng hiện tại",
)
def get_me(current_user: User = Depends(get_current_user)):
    """
    Yêu cầu Authorization: Bearer <access_token>.
    Trả về thông tin của chính user đang đăng nhập.
    """
    return current_user



@router.get(
    "/all",
    response_model=List[UserListResponse],
    summary="Lấy danh sách tất cả user (chỉ Admin)",
)
def get_all_users(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Yêu cầu role == 'admin'.
    Trả về danh sách toàn bộ user trong hệ thống.
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Admin mới có quyền truy cập endpoint này",
        )
    return db.query(User).all()


""" quyen admin co the ban user bang cach set is_active = False, va xoa refresh_token (logout) cua user do """
@router.post(
    "/ban/{user_id}",
    summary="Ban một user (Admin)",
)
def ban_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Yêu cầu role == 'admin'.
    Set is_active = False cho user có id = user_id (đồng nghĩa với việc cho user offline).
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Admin mới có quyền truy cập endpoint này",
        )
    if current_user.id == user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không thể ban chính mình")
    user_to_ban = db.query(User).filter(User.id == user_id).first()
    if not user_to_ban:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User không tồn tại")
    if user_to_ban.role == "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không thể ban admin khác")
    
    user_to_ban.is_active = False
    user_to_ban.updated_at = datetime.now(timezone.utc)
    db.commit()
    
    # Xóa refresh token trên Redis nếu có (ép logout)
    try:
        redis_client.delete(f"refresh:{user_to_ban.id}")
    except Exception as e:
        logger.warning(f"Redis connection warning during user ban: {e}")

    return {"message": f"User {user_to_ban.email} đã bị ban thành công"}


def _format_duration(seconds: int) -> str:
    """Chuyển số giây thành chuỗi dễ đọc tiếng Việt."""
    if seconds < 0:
        seconds = 0
    hours, remainder = divmod(seconds, 3600)
    minutes, secs = divmod(remainder, 60)
    parts = []
    if hours:
        parts.append(f"{hours} giờ")
    if minutes:
        parts.append(f"{minutes} phút")
    parts.append(f"{secs} giây")
    return " ".join(parts)


@router.get(
    "/status/{user_id}",
    response_model=UserStatusResponse,
    summary="Kiểm tra trạng thái online/offline của user (Admin)",
)
def get_user_status(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Yêu cầu role == 'admin'.
    Trả về trạng thái hiện tại (online/offline) của user và thời gian đã ở
    trạng thái đó kể từ lần cuối đăng nhập / đăng xuất (dựa vào `updated_at`).
    - Nếu `updated_at` là NULL (user chưa từng login), duration sẽ là None.
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Admin mới có quyền truy cập endpoint này",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User không tồn tại")

    now = datetime.now(timezone.utc)
    since = user.updated_at

    # SQLAlchemy trả về datetime naive (không có tzinfo) từ MySQL — cần gắn UTC
    if since is not None and since.tzinfo is None:
        since = since.replace(tzinfo=timezone.utc)

    duration_seconds = int((now - since).total_seconds()) if since else None
    duration_human   = _format_duration(duration_seconds) if duration_seconds is not None else "Chưa có dữ liệu"

    return UserStatusResponse(
        id=user.id,
        email=user.email,
        status="online" if user.is_active else "offline",
        since=since,
        duration_seconds=duration_seconds,
        duration_human=duration_human,
    )
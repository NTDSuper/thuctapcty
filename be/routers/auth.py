from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Response, Cookie
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError

import redis
from utils.redis_client import redis_client
from database import get_db
from models.user_model import User
from schemas.user_schema import UserRegister, UserResponse
from schemas.token_schema import (
    LoginRequest,
    TokenResponse,
    AccessTokenResponse,
    RefreshTokenRequest,
)
from utils.password_hash import hash_password, verify_password
from utils.jwt_handler import create_access_token, create_refresh_token, decode_token
import logging

logger = logging.getLogger(__name__)
router   = APIRouter(prefix="/api", tags=["Authentication"])
security = HTTPBearer()



def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    """
    Giải mã access_token từ header Authorization: Bearer <token>.
    Trả về User nếu hợp lệ, ném 401 nếu không.
    """
    token = credentials.credentials
    logger.info("Auth check token")
    # Kiểm tra token trong Redis blacklist với cơ chế dự phòng chống sập
    try:
        if redis_client.get(f"blacklist:{token}"):
            logger.warning("Token in blacklisted")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token đã bị vô hiệu hóa (blacklisted)",
            )
    except redis.exceptions.RedisError as e:
        logger.error(f"Redis error in blacklist check: {e}")

    try:
        payload = decode_token(token)
        logger.info("Token decoded successfully")
        if payload.get("type") != "access":
            logger.warning("Invalid token type")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token type không hợp lệ – yêu cầu access token",
            )
        email: str = payload.get("sub")
        if not email:
            logger.warning("Token missing subject (email)")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token không chứa thông tin người dùng",
            )
    except JWTError:
        logger.warning("Invalid or expired token")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token không hợp lệ hoặc đã hết hạn",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        logger.warning("User not found for token subject")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Không tìm thấy user")
    if not user.is_active:
        logger.warning("User is inactive")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Tài khoản đang ngoại tuyến hoặc đã đăng xuất")
    return user



@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Đăng ký tài khoản mới",
)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """
    Nhận email + password, kiểm tra trùng lặp, hash password rồi lưu vào MySQL.
    """
    logger.info("Attempting to register new user")
    if db.query(User).filter(User.email == payload.email).first():
        logger.warning("User registration failed: Email already exists")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email đã được đăng ký",
        )

    new_user = User(
        email=payload.email,
        password=hash_password(payload.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    logger.info("User registered successfully")
    return new_user



@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Đăng nhập – trả về access_token và refresh_token",
)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    """
    Xác thực email + password.
    Tạo access_token (30 phút) và refresh_token (7 ngày).
    Lưu refresh_token vào DB để hỗ trợ logout.
    """
    user = db.query(User).filter(User.email == payload.email).first()
    logger.info("Attempting to login user")
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không đúng",
        )
    token_data    = {"sub": user.email, "role": user.role}
    access_token  = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    # Lưu refresh token vào Redis (mỗi lần login ghi đè → 1 session duy nhất)
    redis_client.setex(
        f"refresh:{user.id}",
        7 * 24 * 3600,
        refresh_token
    )

    # Cập nhật trạng thái hoạt động và thời gian cập nhật trong DB
    user.is_active = True
    user.updated_at = datetime.now(timezone.utc)
    db.commit()

    # Set HttpOnly Cookie cho refresh token
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        expires=7 * 24 * 3600,
        secure=False,  # Để False cho local HTTP
        samesite="lax",
        path="/",
    )

    return TokenResponse(access_token=access_token, refresh_token=None)


@router.post(
    "/token/refresh",
    response_model=AccessTokenResponse,
    summary="Cấp lại access_token từ refresh_token",
)
def refresh_access_token(
    refresh_token: str = Cookie(None),
    db: Session = Depends(get_db)
):
    """
    Validate refresh_token từ Cookie:
      1. Giải mã và kiểm tra type == 'refresh'
      2. So khớp với refresh_token đang lưu trong Redis (chống reuse sau logout)
    Nếu hợp lệ → cấp access_token mới.
    """
    logger.info("Attempting to refresh access token")
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Không tìm thấy refresh token trong Cookie",
        )

    try:
        decoded = decode_token(refresh_token)
        if decoded.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token type không hợp lệ – yêu cầu refresh token",
            )
        email: str = decoded.get("sub")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token không hợp lệ hoặc đã hết hạn",
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Không tìm thấy người dùng sở hữu token",
        )

    # 2. So khớp với refresh_token đang lưu trong Redis
    stored_refresh = None
    try:
        stored_refresh = redis_client.get(f"refresh:{user.id}")
    except redis.exceptions.RedisError as e:
        logger.error(f"Redis error during refresh token retrieval: {e}")
        # Nếu Redis lỗi, ghi log và không cho phép đi tiếp để đảm bảo tính bảo mật

    if not stored_refresh or stored_refresh != refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token đã bị thu hồi hoặc không tồn tại",
        )

    new_access_token = create_access_token({"sub": user.email, "role": user.role})
    return AccessTokenResponse(access_token=new_access_token)


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Đăng xuất – vô hiệu hóa access_token (blacklist) và refresh_token",
)
def logout(
    response: Response,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    logger.info("Attempting to logout user")
    """
    1. Đưa access token vào blacklist trên Redis với TTL tương ứng thời gian còn lại.
    2. Xóa refresh token khỏi Redis.
    """
    token = credentials.credentials
    try:
        payload = decode_token(token)
        exp = payload.get("exp")
        if exp:
            current_time = datetime.now(timezone.utc).timestamp()
            ttl = int(exp - current_time)
            if ttl > 0:
                # Đưa access token vào blacklist của Redis
                redis_client.setex(f"blacklist:{token}", ttl, "true")
    except Exception as e:
        logger.error(f"Redis error during access token blacklisting: {e}")

    # Xóa refresh token khỏi Redis
    try:
        redis_client.delete(f"refresh:{current_user.id}")
    except redis.exceptions.RedisError as e:
        logger.error(f"Redis error during refresh token deletion: {e}")

    # Cập nhật trạng thái ngoại tuyến và thời gian cập nhật trong DB
    current_user.is_active = False
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()

    # Xóa Cookie refresh token
    response.delete_cookie("refresh_token", path="/", samesite="lax")

    return {"message": "Đăng xuất thành công"}

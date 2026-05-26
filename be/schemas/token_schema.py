from pydantic import BaseModel
from typing import Optional


class LoginRequest(BaseModel):
    """Schema dùng cho POST /login"""
    email: str
    password: str


class TokenResponse(BaseModel):
    """Trả về cả access_token + refresh_token sau đăng nhập"""
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"


class AccessTokenResponse(BaseModel):
    """Trả về access_token mới sau khi refresh"""
    access_token: str
    token_type: str = "bearer"


class RefreshTokenRequest(BaseModel):
    """Body gửi lên POST /token/refresh"""
    refresh_token: str


class TokenData(BaseModel):
    """Payload được giải mã từ JWT"""
    email: Optional[str] = None
    role: Optional[str] = None

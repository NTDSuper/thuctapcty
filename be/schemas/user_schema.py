from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserRegister(BaseModel):
    """Schema dùng cho POST /register"""
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """Schema trả về thông tin user (không có password)"""
    id: int
    email: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    """Schema cho danh sách user (GET /users/all)"""
    id: int
    email: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserStatusResponse(BaseModel):
    """Schema trả về trạng thái online/offline của user (dành cho Admin)"""
    id: int
    email: str
    status: str                       # "online" | "offline"
    since: Optional[datetime]         # thời điểm bắt đầu trạng thái hiện tại (updated_at)
    duration_seconds: Optional[int]   # số giây đã ở trạng thái đó (tính đến thời điểm query)
    duration_human: str               # chuỗi dễ đọc, ví dụ "2 giờ 15 phút 30 giây"

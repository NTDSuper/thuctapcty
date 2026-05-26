# Full-Stack Authentication & Admin Dashboard System

Dự án là một hệ thống xác thực (Authentication) và quản lý người dùng (Admin Dashboard) hoàn chỉnh, được thiết kế theo các tiêu chuẩn bảo mật hiện đại nhất. Hệ thống bao gồm Backend xây dựng trên **FastAPI (Python)** kết hợp **MySQL** & **Redis**, cùng Frontend xây dựng trên **React (Vite + JavaScript)**.

---

## 🚀 Các Tính Năng Nổi Bật

### 1. Hệ thống xác thực HttpOnly Cookie bảo mật cao
*   **Access Token** (JWT) được lưu ở In-Memory phía Client nhằm truy cập API nhanh chóng.
*   **Refresh Token** (JWT) được lưu trữ hoàn toàn trong **HttpOnly Cookie** ở phía trình duyệt (với các thuộc tính `httponly=True`, `samesite="lax"`, `path="/"`). Điều này ngăn chặn triệt để mọi nguy cơ bị đánh cắp phiên đăng nhập qua các cuộc tấn công **XSS** (Cross-Site Scripting).
*   Hỗ trợ cơ chế **tự động gia hạn Access Token** trong suốt (Silent Refresh) khi người dùng thao tác trên giao diện mà không gây gián đoạn trải nghiệm.

### 2. Admin Dashboard quản lý thời gian thực sinh động
*   **Kiểm tra trạng thái hoạt động thực tế**: Khi admin click vào nút kiểm tra, hệ thống sẽ gọi API `/users/status/{user_id}` để tính toán chính xác người dùng đang online hay offline.
*   **Chỉ báo trực quan**: Trực quan hóa trạng thái với chấm tròn nhấp nháy sinh động (Pulsing Dot 🟢) cho Online và chấm đỏ cho Offline.
*   **Tính toán thời lượng chi tiết**: Hiển thị thời gian ở trạng thái hiện tại dưới dạng chuỗi tiếng Việt dễ hiểu (ví dụ: `2 giờ 15 phút 3 giây`).
*   **Cơ chế Ban an toàn**:
    *   Admin có thể ban bất kỳ người dùng thông thường nào. Tài khoản bị ban sẽ bị đưa về trạng thái `is_active = False` và ép đăng xuất ngay lập tức thông qua việc thu hồi Refresh Token trên Redis.
    *   Hệ thống tự động vô hiệu hóa nút Ban đối với tài khoản Admin hiện tại và các tài khoản Admin khác nhằm ngăn ngừa rủi ro tự khóa hoặc khóa chéo lẫn nhau.

### 3. Cấu trúc lại cấu hình Docker Compose an toàn
*   Toàn bộ thông tin nhạy cảm của MySQL (mật khẩu root, tên database) đã được loại bỏ hoàn toàn khỏi file `docker-compose.yml` công khai và chuyển sang lưu trữ ẩn tại file cấu hình môi trường `.env`.

---

## 🛠️ Yêu cầu hệ thống
Để chạy dự án, máy tính của bạn cần được cài đặt:
*   [Node.js](https://nodejs.org/) (Phiên bản v18 trở lên)
*   [Python](https://www.python.org/) (Phiên bản v3.10 trở lên)
*   [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Nếu muốn chạy qua Docker Container)
*   [MySQL Server](https://dev.mysql.com/downloads/installer/) & [Redis Server](https://redis.io/) (Nếu cài đặt thủ công)

---

## ⚙️ Hướng dẫn cài đặt & Chạy ứng dụng

### 1. Cấu hình Biến Môi Trường Backend (`be/.env`)
Tạo hoặc chỉnh sửa file `be/.env` với các nội dung mẫu như sau:
```env
# Database URL kết nối tới MySQL
DATABASE_URL=mysql+pymysql://root:123456@localhost:3306/mydb

# Cấu hình bảo mật JWT
SECRET_KEY=change-this-to-a-long-random-secret-key-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Cấu hình Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Cấu hình MySQL cho Docker (Không bắt buộc nếu chạy cục bộ)
MYSQL_ROOT_PASSWORD=123456
MYSQL_DATABASE=mydb
```

---

### 2. Thiết lập & Chạy Backend (Cục bộ)
Di chuyển vào thư mục `be`:
```bash
cd be
```

Tạo môi trường ảo Python và kích hoạt:
*   **Trên Windows (Command Prompt / PowerShell)**:
    ```bash
    python -m venv venv
    venv\Scripts\activate
    ```
*   **Trên macOS / Linux**:
    ```bash
    python3 -m venv venv
    source venv/bin/activate
    ```

Cài đặt các thư viện cần thiết:
```bash
pip install -r requirements.txt
```

Khởi chạy server FastAPI:
```bash
uvicorn main:app --reload
```
*Backend sẽ chạy tại địa chỉ: `http://localhost:8000`*

---

### 3. Thiết lập & Chạy Frontend (Cục bộ)
Mở một terminal mới và di chuyển vào thư mục `fe`:
```bash
cd fe
```

Cài đặt các gói phụ thuộc (Dependencies):
```bash
npm install
```

Khởi chạy Frontend trong môi trường phát triển (Dev server):
```bash
npm run dev
```
*Frontend sẽ chạy tại địa chỉ: `http://localhost:5173`*

---

### 4. Chạy toàn bộ ứng dụng thông qua Docker Compose
Nếu máy tính của bạn đã bật **Docker Desktop**, bạn chỉ cần chạy 1 lệnh duy nhất tại thư mục `be` để khởi động toàn bộ Backend, MySQL và Redis:
```bash
cd be
docker compose up -d --build
```
Lúc này, Docker sẽ tự động tải các tham số kết nối bảo mật từ file `.env` và thiết lập hệ thống an toàn ở chế độ chạy ngầm.

---

## 📂 Cấu trúc mã nguồn chính
```text
├── be/                          # Thư mục Backend (FastAPI)
│   ├── models/                  # Định nghĩa các bảng dữ liệu MySQL
│   ├── routers/                 # Định nghĩa các API endpoints (auth, users)
│   ├── schemas/                 # Xác thực dữ liệu vào/ra bằng Pydantic
│   ├── utils/                   # Các công cụ bổ trợ (JWT, Hash, Redis Client)
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── main.py
│
├── fe/                          # Thư mục Frontend (ReactJS + Vite)
│   ├── src/
│   │   ├── components/          # Các React Component đã phân rã
│   │   │   ├── Navbar.jsx
│   │   │   ├── Toast.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   └── UserStatusModal.jsx
│   │   ├── App.jsx              # Quản lý State chung & Router phân khối
│   │   ├── App.css
│   │   ├── index.css            # Custom CSS & Custom Modal Styles
│   │   └── main.jsx
│   └── vite.config.js
```

---

## 🔒 Bản quyền & Đóng góp
Dự án được phát triển nhằm mục đích phục vụ thực tập cty và bảo mật hệ thống xác thực người dùng.

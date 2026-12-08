# Hệ thống Lớp học Trực tuyến (Online Classroom — MERN Stack)

## 1. Tổng quan dự án
Hệ thống **Online Classroom** là một nền tảng quản lý lớp học trực tuyến hoàn chỉnh được xây dựng bằng **MERN Stack** (MongoDB, Express, React, Node.js). Dự án hỗ trợ 3 vai trò chính: **Admin**, **Giảng viên (Teacher)**, **Sinh viên (Student)** với các tính năng:

- **Admin**: Quản trị hệ thống, tạo tài khoản GV/SV, quản lý môn học, mở/đóng/ghép lớp, xem dashboard KPI.
- **Giảng viên**: Tự tạo lớp, tải tài liệu (PDF/Video/Text), đăng thông báo, tạo bài tập (File/Text hoặc Trắc nghiệm), chấm điểm, bật/tắt lớp học trực tuyến, xem tiến độ SV.
- **Sinh viên**: Duyệt danh sách lớp mở, ghi danh (kiểm tra trùng lịch & sĩ số), xem tài liệu/bài tập, nộp bài, xem điểm & nhận xét, theo dõi tiến độ, chat real-time theo lớp.
- **Socket.io**: Chat thảo luận real-time trong từng lớp học (phòng chat riêng biệt theo `courseId`).

---

## 2. Cấu trúc Monorepo

```text
online-classroom-mern/
├── server/                   # Backend Node.js + Express + Mongoose
│   ├── src/
│   │   ├── config/           # Kết nối MongoDB (db.js)
│   │   ├── controllers/      # Controller cho Auth, Admin, Course, Assignment, Enrollment, Submission
│   │   ├── middleware/       # Auth/RBAC (authMiddleware), Multer (uploadMiddleware), Error (errorMiddleware)
│   │   ├── models/           # 7 Mongoose Models (User, Subject, Course, Enrollment, Assignment, Submission, Message)
│   │   ├── routes/           # Định tuyến REST API (45 endpoints nghiệp vụ)
│   │   ├── socket/           # Socket.io chat & live handler (chatSocket.js)
│   │   ├── utils/            # Helpers: escapeRegex.js, fileHelper.js
│   │   ├── app.js            # Cấu hình Express app & routes
│   │   └── server.js         # Entry point HTTP + Socket.io server
│   ├── uploads/              # Thư mục lưu file upload (materials/, submissions/) — đã gitignore
│   ├── .env.example          # Mẫu biến môi trường server
│   └── package.json
├── client/                   # Frontend React (Vite + Tailwind CSS v3)
│   ├── src/
│   │   ├── api/              # axiosClient.js và các API module
│   │   ├── components/       # Layout, ProtectedRoute, LoadingSpinner, ProfileModal, ChangePasswordModal
│   │   ├── context/          # AuthContext.jsx
│   │   ├── pages/            # HomePage, LoginPage và 17 trang Admin / Teacher / Student
│   │   ├── utils/            # downloadHelper.js (Blob), scheduleHelper.jsx
│   │   ├── App.jsx           # Routing + Protected Routes
│   │   └── main.jsx          # Entry point Vite
│   ├── .env.example          # Mẫu biến môi trường client
│   └── package.json
├── .gitignore                # Chặn node_modules/, .env, server/uploads/*
├── package.json              # Scripts gốc: install-all, start (concurrently)
└── README.md                 # Tài liệu hướng dẫn cài đặt & chạy cục bộ
```

---

## 3. Yêu cầu tiên quyết (Prerequisites)

| Công cụ | Phiên bản khuyến nghị | Ghi chú |
|---------|----------------------|---------|
| **Node.js** | ≥ 18.x (LTS) | `node -v` để kiểm tra |
| **npm** | ≥ 9.x | Đi kèm Node.js |
| **MongoDB Community Server** | ≥ 6.0 | Chạy local tại `mongodb://127.0.0.1:27017` |
| **MongoDB Compass** | Mới nhất | GUI tạo Admin đầu tiên, xem dữ liệu |
| **Git** | Mới nhất | Clone repo |
| **Python** | ≥ 3.12 | Chỉ cần nếu chạy bộ browser E2E |

> **Lưu ý**: Không dùng Docker/Atlas — MongoDB chạy cục bộ trên máy giảng viên.

---

## 4. Cài đặt biến môi trường (`.env`)

### 4.1. Server (`server/.env`)
Sao chép từ `server/.env.example` → `server/.env` và điền giá trị thực:

```bash
cp server/.env.example server/.env
```

| Biến | Mô tả | Ví dụ |
|------|-------|-------|
| `PORT` | Cổng Express server | `5001` |
| `MONGO_URI` | Chuỗi kết nối MongoDB local | `mongodb://127.0.0.1:27017/online_classroom` |
| `JWT_SECRET` | Khóa bí mật ký JWT (dài, ngẫu nhiên) | `x7K9mP2qR8vL5nW3eT6yU1iO4pA8sD` |
| `JWT_EXPIRES_IN` | Thời gian hết hạn token | `7d` |
| `CLIENT_URL` | Origin frontend (CORS) | `http://localhost:5173` |
| `NODE_ENV` | Môi trường | `development` |

### 4.2. Client (`client/.env`)
Sao chép từ `client/.env.example` → `client/.env`:

```bash
cp client/.env.example client/.env
```

| Biến | Mô tả | Ví dụ |
|------|-------|-------|
| `VITE_API_URL` | Base URL API backend | `http://localhost:5001/api` |

---

## 5. Tạo tài khoản Admin đầu tiên (Bắt buộc, thủ công)

> **Quan trọng**: Không có endpoint `/api/auth/register` công khai. Admin đầu tiên **phải** tạo trực tiếp trên MongoDB Compass (hoặc `mongosh`) với mật khẩu đã băm `bcrypt`.

### Các bước:

1. Mở **MongoDB Compass**, kết nối `mongodb://127.0.0.1:27017/online_classroom`.
2. Chọn database `online_classroom` → collection `users` → **Add Data** → **Insert Document**.
3. Dán document sau (đã thay `password` bằng hash bcrypt thực tế):

```json
{
  "userCode": "ADMIN01",
  "name": "Quản trị viên",
  "email": "<email-admin-cua-ban>",
  "password": "<chuoi-bcrypt-hash-tao-o-buoc-duoi>",
  "role": "admin",
  "isLocked": false,
  "tokenVersion": 0
}
```

### Tạo hash bcrypt (chạy một lần local, **không commit**):
```bash
# Terminal tại thư mục online-classroom-mern/server
node -e "console.log(require('bcryptjs').hashSync('<mat-khau-cua-ban>', 10))"
```
- Copy chuỗi hash ra (bắt đầu bằng `$2a$10$` hoặc `$2b$10$`) → dán vào trường `password` ở trên.
- Mật khẩu gốc **chỉ bạn biết**, tuyệt đối không ghi vào mã nguồn hay repo.

4. Bấm **Insert**. Đã có Admin để đăng nhập hệ thống.

---

## 6. Cài đặt & Chạy dự án

### 6.1. Cài đặt dependencies (chạy 1 lần)
```bash
# Ở thư mục gốc online-classroom-mern/
npm run install-all
```
Lệnh này chạy lần lượt: `npm install` (root), `npm install --prefix server`, `npm install --prefix client`.

### 6.2. Khởi động Backend + Frontend cùng lúc
```bash
npm start
```
- Sử dụng `concurrently` để chạy song song:
  - **Backend**: `npm run dev --prefix server` → `http://localhost:5001`
  - **Frontend**: `npm run dev --prefix client` → `http://localhost:5173`

### 6.3. Kiểm tra
- Mở trình duyệt: `http://localhost:5173`
- Đăng nhập với email Admin vừa tạo + mật khẩu gốc (chưa hash).
- Kiểm tra backend: `http://localhost:5001/api/health`

---

## 7. Chạy kiểm thử E2E

Bộ kiểm thử nằm trong `e2e-tests/`, gồm kiểm thử API/bảo mật/Socket.io bằng Node.js và luồng giao diện bằng Playwright. Phần API yêu cầu Node.js `24+`; phần browser yêu cầu Python `3.12+` và Chromium. Cần khởi động MongoDB cùng frontend/backend trước khi chạy.

### Cài dependencies kiểm thử (chạy một lần)
```bash
# Tại thư mục gốc
npm install --prefix e2e-tests
python -m pip install playwright
python -m playwright install chromium
```

Tạo `e2e-tests/.env` từ `.env.example` và đặt `API_URL=http://127.0.0.1:5001` để khớp với cấu hình backend mặc định; giữ `CLIENT_URL=http://localhost:5173`.

### Chạy toàn bộ hoặc từng phần
```bash
cd e2e-tests
node run-all.js              # Chạy API rồi đến browser E2E
node run-all.js --api-only   # Chỉ chạy API, bảo mật và Socket.io
node run-all.js --browser-only
node run-all.js --dry-run    # In kế hoạch chạy, không cần server/DB
```

Có thể chạy browser theo suite (`--suite admin|teacher|student|realtime`) hoặc chụp ảnh giao diện bằng `--screenshots-dir <đường-dẫn>`. Bộ test tạo dữ liệu tạm trong MongoDB và tự dọn trong quá trình teardown.

---

## 8. Sơ đồ Kiến trúc hệ thống (Mermaid)

```mermaid
flowchart TB
    subgraph Client["Frontend (React + Vite + Tailwind) :5173"]
        UI[UI Components\nPages / Layouts / Hooks]
        AuthCtx[AuthContext\nJWT + User Info]
        SocketClient[Socket.io Client\nReal-time Chat]
        API[Axios Service\nBaseURL: /api]
    end

    subgraph Server["Backend (Express + Mongoose) :5001"]
        Express[Express App\nMiddleware: CORS, body parser, Multer]
        AuthMW[Auth Middleware\nverifyAccessToken]
        RBAC[RBAC Middleware\nrequireRole('admin'|'teacher'|'student')]
        
        subgraph Routes["REST API Routes (45 business endpoints)"]
            AuthR[/api/auth\nlogin, me, change-password]
            AdminR[/api/admin\ndashboard, users, subjects, courses, transfer]
            CourseR[/api/courses\nmy-teaching, CRUD, materials, announcements, students]
            AssignR[/api/assignments\nCRUD, submissions, grade]
            EnrollR[/api/enrollments\ncreate, my-courses, progress]
            SubR[/api/submissions\ncreate, download]
            ChatR[/api/courses/:id/messages\nhistory]
        end
        
        subgraph SocketIO["Socket.io Server"]
            SockAuth[Socket Auth Middleware\nJWT handshake]
            JoinRoom[join_course(courseId)\nvalidate enrollment]
            SendMsg[send_message\nsave to MongoDB + broadcast]
        end
        
        Mongoose[Mongoose ODM\n7 Models + Indexes]
    end

    subgraph DB["MongoDB :27017\nDatabase: online_classroom"]
        Users[(users)]
        Subjects[(subjects)]
        Courses[(courses)]
        Enrollments[(enrollments)]
        Assignments[(assignments)]
        Submissions[(submissions)]
        Messages[(messages)]
    end

    Uploads[(Local filesystem\nserver/uploads)]

    UI --> AuthCtx
    UI --> SocketClient
    UI --> API
    API --> Express
    SocketClient --> SocketIO
    
    Express --> AuthMW
    Express --> Uploads
    AuthMW --> RBAC
    RBAC --> Routes
    Routes --> Mongoose
    Mongoose --> DB
    
    SocketIO --> SockAuth
    SockAuth --> JoinRoom
    JoinRoom --> SendMsg
    SendMsg --> Mongoose
    
    style Client fill:#e3f2fd,stroke:#1565c0
    style Server fill:#fff3e0,stroke:#ef6c00
    style DB fill:#e8f5e9,stroke:#2e7d32
```

---

## 9. Tài liệu tham khảo
- `README.md` — Hướng dẫn cài đặt, biến môi trường, tạo Admin và khởi chạy cục bộ.
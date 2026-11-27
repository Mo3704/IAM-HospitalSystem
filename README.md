# 🏥 Hospital Management System

A secure Hospital Management System with Keycloak Identity and Access Management (IAM).

---

## 👥 Team Members

| Name | Student ID |
|------|------------|
| Ahmed Yasser Ahmed | 2205106 |
| Mohamed Ahmed Ramadan | 2205043 |
| Mohamed Abderlrahman Awad | 22050114 |
| Omar Ahmed Hemaid | 2205213 |
| Mohamed Ahmed Elesh | 2205044 |
| Hossam Ahmed Eldosoky | 2205097 |
| Abdelrahman Ayman Elsayed Warshan | 2205197 |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                   │
│                     http://localhost:5173                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Login     │  │  Dashboard  │  │  Patients   │              │
│  │   Page      │  │    Page     │  │    Page     │              │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘              │
│         │                │                │                      │
│         └────────────────┴────────────────┘                      │
│                          │                                       │
│              ┌───────────┴───────────┐                          │
│              │   Keycloak JS Client  │                          │
│              │   (Authorization Code │                          │
│              │        Flow)          │                          │
│              └───────────┬───────────┘                          │
└──────────────────────────┼──────────────────────────────────────┘
                           │ JWT Access Token
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    KEYCLOAK IAM SERVER                          │
│                   http://localhost:8080                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Realm:    │  │   Clients:  │  │   Roles:    │              │
│  │  hospital-  │  │  frontend   │  │   admin     │              │
│  │   realm     │  │  backend    │  │   doctor    │              │
│  │             │  │             │  │   nurse     │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                           │ JWT Validation
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND (Flask API)                         │
│                    http://localhost:5000                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  JWT Auth   │  │    RBAC     │  │   REST API  │              │
│  │ Middleware  │──│  Decorator  │──│   Routes    │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│                          │                                       │
│              ┌───────────┴───────────┐                          │
│              │      SQLAlchemy       │                          │
│              │         ORM           │                          │
│              └───────────┬───────────┘                          │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SQLite DATABASE                               │
│                     hospital.db                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Patients   │  │   Doctors   │  │Appointments │              │
│  │   Table     │◄─┤    Table    │◄─┤    Table    │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

---

## ⚙️ Setup and Run Instructions

### Prerequisites
- Python 3.9+
- Node.js 18+
- Docker & Docker Compose

### Step 1: Start Keycloak
```bash
docker-compose up -d
```
Wait for Keycloak to start at http://localhost:8080

### Step 2: Import Users to Keycloak
```bash
cd backend
pip install -r requirements.txt
python import_users.py
```

### Step 3: Start Backend
```bash
cd backend
python run.py
```
Backend runs at http://localhost:5000

### Step 4: Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at http://localhost:5173

---

## 🔐 Test User Credentials

| Username | Password | Role | Permissions |
|----------|----------|------|-------------|
| `admin1` | `Admin@123` | Admin | Full CRUD on all entities |
| `doctor1` | `Doctor@123	` | Doctor | View patients, Manage own appointments |
| `doctor2` | `Doctor@123` | Doctor | View patients, Manage own appointments |
| `nurse1` | `Nurse@123` | Nurse | View patients, View appointments |
| `nurse2` | `Nurse@123` | Nurse | View patients, View appointments |

---

## 👤 Role Descriptions

### 🔴 Admin
- **Full Access** to all system features
- Create, Read, Update, Delete **Patients**
- Create, Read, Update, Delete **Doctors**
- Create, Read, Update, Delete **Appointments**
- Assign any doctor to appointments
- View all users and manage roles

### 🔵 Doctor
- **Read** patients information
- **Create** appointments (auto-assigned as doctor)
- **Update** own appointments only
- **View** only their assigned appointments
- Add diagnosis and prescriptions

### 🟢 Nurse
- **Read** patients information
- **Read** all appointments
- Cannot create or modify appointments
- Cannot access doctor management

---

## 🛡️ Security Features

| Feature | Implementation |
|---------|---------------|
| **Authentication** | Keycloak OpenID Connect |
| **Authorization** | Role-Based Access Control (RBAC) |
| **Token Type** | JWT Access Tokens |
| **Token Flow** | Authorization Code Flow |
| **API Protection** | `@token_required` decorator |
| **Role Protection** | `@roles_required` decorator |
| **CORS** | Configured for frontend origin |

---

## 📊 HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| `200` | OK | Successful GET, PUT requests |
| `201` | Created | Successful POST (new resource) |
| `401` | Unauthorized | Missing or invalid token |
| `403` | Forbidden | Valid token but insufficient role |
| `404` | Not Found | Resource doesn't exist |
| `500` | Server Error | Internal server error |

---

## 📸 Screenshots

### Login Page
![Login](screenshots/login.png)
*Keycloak-powered secure login with hospital branding*

### Dashboard
![Dashboard](screenshots/dashboard.png)
*Role-based dashboard with stats and quick actions*

### Patients Management
![Patients](screenshots/patients.png)
*CRUD operations for patient records*

### Appointments
![Appointments](screenshots/appointments.png)
*Appointment scheduling with doctor assignment*

---

## 📁 Project Structure

```
hospital-management/
├── docker-compose.yml          # Keycloak container
├── README.md                   # This file
│
├── backend/
│   ├── app/
│   │   ├── __init__.py        # Flask app factory
│   │   ├── config.py          # Configuration
│   │   ├── models/            # SQLAlchemy models
│   │   ├── routes/            # API endpoints
│   │   └── middleware/        # JWT auth & RBAC
│   ├── import_users.py        # Keycloak user import
│   ├── run.py                 # Entry point
│   └── requirements.txt       # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── hooks/             # Custom hooks
│   │   └── services/          # API & Keycloak
│   └── package.json           # Node dependencies
│
└── keycloak/
    └── themes/
        └── hospital-theme/    # Custom login theme
```

---

## 📝 API Endpoints

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/patients` | All | List patients |
| POST | `/api/patients` | Admin | Create patient |
| GET | `/api/doctors` | All | List doctors |
| POST | `/api/doctors` | Admin | Create doctor |
| GET | `/api/appointments` | All* | List appointments |
| POST | `/api/appointments` | Admin, Doctor | Create appointment |

*Doctors only see their own appointments

---

## 🚀 Technologies Used

- **Frontend:** React 18, Vite, React Router
- **Backend:** Flask, SQLAlchemy, Flask-CORS
- **Database:** SQLite
- **IAM:** Keycloak 23.0
- **Auth:** JWT, OpenID Connect
- **Container:** Docker, Docker Compose

---

**© 2025 Hospital Management System - Digital Identity Course Project**

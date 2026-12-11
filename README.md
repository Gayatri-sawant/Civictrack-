# CivicTrack — AI-Powered Civic Complaint Management Platform

CivicTrack is a full-stack civic issue reporting, AI routing, municipal workflow, and analytics platform built with **FastAPI**, **MySQL + SQLAlchemy**, **Scikit-learn (TF-IDF, Logistic Regression, Naive Bayes)**, **Cloudinary**, **React.js + Tailwind CSS**, and **Leaflet + OpenStreetMap**.

---

## Tech Stack

- **Backend**: Python 3.12, FastAPI, SQLAlchemy, PyMySQL, Pydantic v2, PyJWT, Argon2 (`pwdlib`)
- **Machine Learning**: Scikit-learn (`TfidfVectorizer`, `LogisticRegression`, `MultinomialNB`, `cosine_similarity`), Joblib, Pandas, NumPy
- **Image Storage**: Cloudinary
- **Database**: MySQL (`civictrack_db`)
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Leaflet + OpenStreetMap + Nominatim + Browser Geolocation API

---

## Project Structure

```text
CivicTrack/
├── backend/
│   ├── app/
│   │   ├── dependencies/   # JWT & RBAC dependencies (Admin, Citizen, Dept Head, Staff)
│   │   ├── ml/             # Preprocessing, training/evaluation, category, priority, duplicate detector
│   │   ├── models/         # SQLAlchemy ORM models (10 tables)
│   │   ├── routes/         # FastAPI routers (auth, admin, complaints, assignments, municipal, ml, notifications, feedback, metadata)
│   │   ├── schemas/        # Pydantic v2 request/response schemas
│   │   ├── services/       # Business logic & transactional state transitions
│   │   ├── utils/          # Security (Argon2 + JWT) & Cloudinary config
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── create_admin.py
│   ├── test_cloudinary.py
│   └── test_database.py
├── datasets/               # Original BMC dataset + generated civic text corpus
├── trained_models/         # Saved .joblib pipelines & model_evaluation.json
├── frontend/               # React + Tailwind + Leaflet SPA
├── requirements.txt
├── seed_data.py
└── create_admin.py
```

---

## Setup & Running Locally

### 1. Backend Setup

```powershell
# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# Verify MySQL & Cloudinary connectivity
python -m backend.test_database
python -m backend.test_cloudinary

# (Optional) Seed default departments and categories if empty
python seed_data.py

# Train & evaluate ML models (saves to trained_models/)
python -m backend.app.ml.train_models

# Start FastAPI server (Swagger UI at http://127.0.0.1:8000/docs)
uvicorn backend.app.main:app --reload --port 8000
```

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` (configured to talk to `http://127.0.0.1:8000`, override with `VITE_API_URL` if needed).

---

## Key Workflows & Endpoints

- **Auth & Profile**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- **Metadata**: `GET /departments`, `GET /categories`
- **Admin**: `GET /admin/pending-users`, `PATCH /admin/users/{id}/approve`, `PATCH /admin/users/{id}/reject`, `PATCH /admin/users/{id}/designation`, `GET /admin/users`, `GET /admin/complaints`, `GET /admin/analytics`
- **Complaints & Tracking**: `POST /complaints/`, `GET /complaints/my-complaints`, `GET /complaints/{id}`, `GET /complaints/{id}/history`, `GET /complaints/{id}/track`, `PATCH /complaints/{id}/status`, `POST /complaints/{id}/reopen`, `POST /complaints/{id}/reject`
- **Assignments & Municipal Workflow**: `POST /assignments/`, `GET /department/dashboard`, `GET /department/complaints`, `GET /department/complaints/unassigned`, `GET /department/staff`, `GET /department/assignments`, `GET /staff/dashboard`, `GET /staff/assignments`, `POST /staff/assignments/{id}/accept`, `POST /staff/assignments/{id}/start`, `POST /staff/assignments/{id}/progress`, `POST /staff/assignments/{id}/resolve`
- **ML & Intelligence**: `POST /ml/predict-preview`, `GET /ml/model-info`, `GET /ml/complaints/{id}`, `PATCH /ml/complaints/{id}/priority`
- **Notifications & Feedback**: `GET /notifications/`, `GET /notifications/unread-count`, `PATCH /notifications/{id}/read`, `PATCH /notifications/read-all`, `POST /complaints/{id}/feedback`, `GET /complaints/{id}/feedback`

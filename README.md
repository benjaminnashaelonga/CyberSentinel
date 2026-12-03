# CyberSentinel

**Cybersecurity Management Platform**

CyberSentinel is a cybersecurity management platform designed to centralize security monitoring and help organizations manage their IT security environment.

The project combines a modern web interface with a Python backend and a MySQL database.

> **Project status:** Under active development.

## Features

- **Dashboard** — Centralized security overview.
- **Threat Management** — View and manage security threats.
- **Alerts Management** — Monitor and manage security alerts.
- **Asset Management** — Organize and track IT assets.
- **Reports** — Access security reports.
- **Authentication** — User authentication with JWT.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Build Tool | Vite |
| Backend | Python, FastAPI |
| Database | MySQL |
| ORM | SQLAlchemy |
| Authentication | JWT |

## Project Architecture

```text
CyberSentinel/
├── backend/
│   ├── app/
│   ├── routers/
│   └── main.py
├── frontend/
│   └── src/
├── routers/
├── .gitignore
└── README.md
```

*The architecture may evolve as development progresses.*

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- MySQL
- Git

### Clone the repository

```bash
git clone https://github.com/benjaminnashaelonga/CyberSentinel.git
cd CyberSentinel
```

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables in a `.env` file. Do not publish passwords or secret keys.

Start the API using the command configured for your backend:

```bash
uvicorn main:app --reload
```

API documentation:

`http://127.0.0.1:8000/docs`

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Use the local URL displayed by Vite in your terminal.

## Security

- Sensitive configuration belongs in environment variables.
- Never commit `.env` files or database credentials.
- Use a strong, unique JWT secret.
- Configure production security settings before deployment.

## Developer

**Benjamin Nasha Elonga**

GitHub: [@benjaminnashaelonga](https://github.com/benjaminnashaelonga)

Repository: [CyberSentinel](https://github.com/benjaminnashaelonga/CyberSentinel)

---

*CyberSentinel — Building a more organized approach to cybersecurity management.*
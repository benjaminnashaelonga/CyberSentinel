\# CyberSentinel — Technical Architecture



\## 1. Overview



CyberSentinel is a cybersecurity management platform built with a React frontend, a FastAPI backend and a MySQL database.



The architecture separates the presentation layer, application logic and data persistence.



\## 2. Technology Stack



| Layer | Technology |

|---|---|

| Frontend | React, TypeScript |

| Frontend development server | Vite |

| Backend API | Python, FastAPI |

| Data validation | Pydantic |

| ORM | SQLAlchemy |

| Database | MySQL |

| Database driver | PyMySQL |

| Environment configuration | python-dotenv |

| Authentication | JWT |



\## 3. Architecture Diagram



```text

+--------------------------------------+

|          FRONTEND                    |

|           React / TypeScript         |

|                                      |

| Dashboard | Threats | Alerts         |

| Assets    | Reports                  |

+------------------+-------------------+

&#x20;                  |

&#x20;                  | HTTP / API

&#x20;                  v

+--------------------------------------+

|             BACKEND                  |

|               FastAPI                |

|                                      |

| Authentication Router                |

| Dashboard Router                     |

| Assets Router                        |

| Threats Router                       |

| Alerts Router                        |

| Reports Router                       |

+------------------+-------------------+

&#x20;                  |

&#x20;                  v

+--------------------------------------+

|          DATA ACCESS LAYER           |

|              SQLAlchemy              |

|                                      |

| Models | SessionLocal | Engine       |

+------------------+-------------------+

&#x20;                  |

&#x20;                  v

+--------------------------------------+

|             DATABASE                 |

|                MySQL                 |

|                                      |

| Users | Assets | Security Events     |

| Alerts                              |

+--------------------------------------+

```



\## 4. Frontend Layer



The frontend is developed with React and TypeScript.



Main interface modules:



\- `Dashboard.tsx` — Security dashboard.

\- `Threats.tsx` — Threat management.

\- `Alerts.tsx` — Alert management.

\- `Assets.tsx` — IT asset management.

\- `Reports.tsx` — Security reports.

\- `App.tsx` — Main application interface.

\- `main.tsx` — Frontend entry point.



\## 5. Backend Layer



The backend uses FastAPI to expose application endpoints.



Main entry point:



`backend/main.py`



The application is started in development mode using:



```bash

uvicorn main:app --reload

```



The API registers six routers:



| Router | Responsibility |

|---|---|

| auth.py | Authentication |

| dashboard.py | Dashboard data |

| assets.py | Asset management |

| threats.py | Threat management |

| alerts.py | Alert management |

| reports.py | Report generation and data |



The API also exposes root and health-check endpoints.



\## 6. Database Layer



CyberSentinel uses MySQL with SQLAlchemy.



The active database configuration is:



`backend/database.py`



It provides:



\- `engine` — Database connection engine.

\- `SessionLocal` — Database session factory.

\- `Base` — Declarative model base.



Database configuration is loaded from environment variables in `.env`.



\### Data Models



The current SQLAlchemy models include:



\- `User`

\- `Asset`

\- `SecurityEvent`

\- `Alert`



Tables are initialized through SQLAlchemy metadata in the main application.



\## 7. Security and Configuration



\- Environment variables are used for database configuration.

\- JWT is used for authentication.

\- CORS is configured for the local frontend development origins.

\- Database access is managed through SQLAlchemy sessions.

\- Secret keys and database credentials must never be committed to Git.



\## 8. Development Structure



```text

CyberSentinel/

├── backend/

│   ├── main.py

│   ├── database.py

│   ├── models.py

│   ├── routers/

│   │   ├── auth.py

│   │   ├── dashboard.py

│   │   ├── assets.py

│   │   ├── threats.py

│   │   ├── alerts.py

│   │   └── reports.py

│   └── requirements.txt

├── frontend/

│   └── src/

│       ├── App.tsx

│       ├── Dashboard.tsx

│       ├── Threats.tsx

│       ├── Alerts.tsx

│       ├── Assets.tsx

│       └── Reports.tsx

├── docs/

│   └── ARCHITECTURE.md

└── README.md

```



\## 9. Current Architecture Notes



The active backend entry point is `backend/main.py`.



The files `backend/app/main.py` and `backend/app/core/database.py` contain an additional application/database configuration. They are not used by the confirmed `uvicorn main:app --reload` startup command.



The architecture documentation will evolve as the platform develops.



\## 10. Project Status



CyberSentinel is under active development. This document describes the currently identified project structure and components.


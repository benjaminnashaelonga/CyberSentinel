
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine

from routers.auth import router as auth_router
from routers.dashboard import router as dashboard_router
from routers.assets import router as assets_router
from routers.threats import router as threats_router
from routers.alerts import router as alerts_router
from routers.reports import router as reports_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CyberSentinel API",
    description="Advanced Security Monitoring Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(assets_router)
app.include_router(threats_router)
app.include_router(alerts_router)
app.include_router(reports_router)


@app.get("/")
def root():
    return {
        "message": "CyberSentinel API opérationnelle",
        "status": "online",
        "version": "1.0.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CyberSentinel"
    }

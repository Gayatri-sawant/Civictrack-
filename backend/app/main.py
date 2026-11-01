from fastapi import FastAPI

from backend.app.config import settings
from backend.app.routes.auth_routes import router as auth_router
from backend.app.routes.admin_routes import router as admin_router

# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG
)


# Register authentication routes
app.include_router(auth_router)
app.include_router(admin_router)


# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to CivicTrack API",
        "status": "Running successfully"
    }
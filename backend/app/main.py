from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.routes.complaint_routes import router as complaint_router
from backend.app.config import settings
from backend.app.routes.auth_routes import router as auth_router
from backend.app.routes.admin_routes import router as admin_router
from backend.app.routes.assignment_routes import router as assignment_router
from backend.app.routes.notification_routes import router as notification_router
from backend.app.routes.municipal_routes import (
    department_router,
    staff_router,
)
from backend.app.routes.ml_routes import router as ml_router
from backend.app.routes.feedback_routes import router as feedback_router
from backend.app.routes.metadata_routes import router as metadata_router

# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register authentication routes
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(complaint_router)
app.include_router(assignment_router)
app.include_router(notification_router)
app.include_router(department_router)
app.include_router(staff_router)
app.include_router(ml_router)
app.include_router(feedback_router)
app.include_router(metadata_router)

# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to CivicTrack API",
        "status": "Running successfully"
    }

from fastapi.openapi.utils import get_openapi

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )

    schema_name = "Body_submit_complaint_complaints__post"

    image_schema = openapi_schema["components"]["schemas"][schema_name]["properties"]["images"]

    image_schema["items"] = {
        "type": "string",
        "format": "binary"
    }

    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi
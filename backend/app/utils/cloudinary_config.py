import cloudinary
from backend.app.config import settings

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True
)

print("Cloudinary configuration loaded")
print("API Key Loaded:", bool(settings.CLOUDINARY_API_KEY))
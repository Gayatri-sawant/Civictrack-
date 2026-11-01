import cloudinary.api
from backend.app.utils import cloudinary_config

try:
    result = cloudinary.api.ping()


    print("Cloudinary connected successfully!")
    print(result)
   

except Exception as e:
    print("Cloudinary connection failed!")
    print(e)

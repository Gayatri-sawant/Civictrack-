import cloudinary.uploader

def upload_complaint_image(file):


    result = cloudinary.uploader.upload(
        file.file,
        folder="civictrack/complaints",
        resource_type="image"
    )

    return {
        "image_url": result["secure_url"],
        "public_id": result["public_id"]
    }


def delete_complaint_image(public_id):


    result = cloudinary.uploader.destroy(public_id)

    return result


from backend.app.database import SessionLocal
from backend.app.models import Department, Category

#default departments
def seed_departments(db):

    departments = [
        "Road Department",
        "Waste Management Department",
        "Water Supply Department",
        "Drainage Department",
        "Streetlight Department",
        "Pollution Control Department"
    ]

    for name in departments:

        existing = db.query(Department).filter(
            Department.department_name == name
        ).first()

        if not existing:
            db.add(Department(department_name=name))

    db.commit()

    print("Departments inserted successfully!")


def seed_categories(db):

    category_department = {
        "Road": "Road Department",
        "Garbage": "Waste Management Department",
        "Water": "Water Supply Department",
        "Drainage": "Drainage Department",
        "Streetlight": "Streetlight Department",
        "Pollution": "Pollution Control Department"
    }

    for category_name, department_name in category_department.items():

        department = db.query(Department).filter(
            Department.department_name == department_name
        ).first()

        existing = db.query(Category).filter(
            Category.category_name == category_name
        ).first()

        if not existing:
            db.add(
                Category(
                    category_name=category_name,
                    department_id=department.id
                )
            )

    db.commit()

    print("Categories inserted successfully!")


if __name__ == "__main__":

    db = SessionLocal()

    try:
        seed_departments(db)
        seed_categories(db)

        print("Database initialization completed!")

    except Exception as e:
        db.rollback()
        print("Error:", e)

    finally:
        db.close()
from typing import List

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.category import Category
from backend.app.models.department import Department

router = APIRouter(tags=["Metadata"])


class DepartmentItem(BaseModel):
    id: int
    department_name: str
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)


class CategoryItem(BaseModel):
    id: int
    category_name: str
    description: str | None = None
    department_id: int
    department_name: str | None = None


@router.get("/departments", response_model=List[DepartmentItem])
def list_departments(db: Session = Depends(get_db)):
    return (
        db.query(Department)
        .filter(Department.is_active == True)
        .order_by(Department.id.asc())
        .all()
    )


@router.get("/categories", response_model=List[CategoryItem])
def list_categories(db: Session = Depends(get_db)):
    cats = (
        db.query(Category)
        .filter(Category.is_active == True)
        .order_by(Category.id.asc())
        .all()
    )
    return [
        {
            "id": c.id,
            "category_name": c.category_name,
            "description": c.description,
            "department_id": c.department_id,
            "department_name": c.department.department_name if c.department else None,
        }
        for c in cats
    ]

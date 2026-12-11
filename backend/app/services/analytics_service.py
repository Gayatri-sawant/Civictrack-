from datetime import date, datetime, time
from typing import List, Optional

from sqlalchemy import case, func, literal_column, or_
from sqlalchemy.orm import Session, joinedload

from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.category import Category
from backend.app.models.complaint import (
    Complaint,
    ComplaintPriority,
    ComplaintStatus,
)
from backend.app.models.department import Department
from backend.app.models.user import User, UserRole, VerificationStatus


def _apply_complaint_filters(
    query,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    department_id: Optional[int] = None,
    joined_category: bool = False,
):
    if department_id is not None:
        if not joined_category:
            query = query.join(Category, Complaint.category_id == Category.id)
        query = query.filter(Category.department_id == department_id)

    if start_date is not None:
        query = query.filter(
            Complaint.created_at >= datetime.combine(start_date, time.min)
        )

    if end_date is not None:
        query = query.filter(
            Complaint.created_at <= datetime.combine(end_date, time.max)
        )

    return query


def get_admin_analytics(
    db: Session,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    department_id: Optional[int] = None,
) -> dict:
    """Compute platform KPIs and chart series via SQL aggregation queries."""
    # 1. User KPIs via SQL aggregation
    user_stats = (
        db.query(
            func.count(User.id).label("total_users"),
            func.coalesce(
                func.sum(case((User.role == UserRole.CITIZEN, 1), else_=0)), 0
            ).label("total_citizens"),
            func.coalesce(
                func.sum(case((User.role == UserRole.MUNICIPAL_STAFF, 1), else_=0)), 0
            ).label("total_municipal_staff"),
            func.coalesce(
                func.sum(
                    case(
                        (
                            (User.verification_status == VerificationStatus.PENDING)
                            & (User.role.in_([UserRole.CITIZEN, UserRole.MUNICIPAL_STAFF])),
                            1,
                        ),
                        else_=0,
                    )
                ),
                0,
            ).label("pending_approvals"),
        )
        .one()
    )

    # 2. Complaint KPIs via SQL aggregation
    comp_q = db.query(
        func.count(Complaint.id).label("total_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.SUBMITTED, 1), else_=0)), 0
        ).label("submitted_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.ASSIGNED, 1), else_=0)), 0
        ).label("assigned_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.IN_PROGRESS, 1), else_=0)), 0
        ).label("in_progress_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.RESOLVED, 1), else_=0)), 0
        ).label("resolved_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.REJECTED, 1), else_=0)), 0
        ).label("rejected_complaints"),
        func.coalesce(
            func.sum(case((Complaint.status == ComplaintStatus.REOPENED, 1), else_=0)), 0
        ).label("reopened_complaints"),
        func.coalesce(
            func.sum(case((Complaint.priority == ComplaintPriority.HIGH, 1), else_=0)), 0
        ).label("high_priority_complaints"),
        func.avg(
            case(
                (
                    (Complaint.status == ComplaintStatus.RESOLVED)
                    & (Complaint.resolved_at.isnot(None)),
                    func.timestampdiff(
                        literal_column("SECOND"), Complaint.created_at, Complaint.resolved_at
                    ) / 3600.0,
                ),
                else_=None,
            )
        ).label("avg_resolution_hours"),
    )
    comp_q = _apply_complaint_filters(comp_q, start_date, end_date, department_id)
    comp_stats = comp_q.one()

    # 3. Complaints by status
    status_q = db.query(Complaint.status, func.count(Complaint.id))
    status_q = _apply_complaint_filters(status_q, start_date, end_date, department_id)
    status_rows = status_q.group_by(Complaint.status).all()
    status_map = {s.value: int(cnt) for s, cnt in status_rows}
    complaints_by_status = [
        {"label": s.value, "count": status_map.get(s.value, 0)}
        for s in ComplaintStatus
    ]

    # 4. Complaints by priority
    prio_q = db.query(Complaint.priority, func.count(Complaint.id))
    prio_q = _apply_complaint_filters(prio_q, start_date, end_date, department_id)
    prio_rows = prio_q.group_by(Complaint.priority).all()
    prio_map = {p.value: int(cnt) for p, cnt in prio_rows}
    complaints_by_priority = [
        {"label": p.value, "count": prio_map.get(p.value, 0)}
        for p in ComplaintPriority
    ]

    # 5. Complaints by category
    cat_q = (
        db.query(
            func.coalesce(Category.category_name, "Uncategorized").label("cat_name"),
            func.count(Complaint.id),
        )
        .outerjoin(Category, Complaint.category_id == Category.id)
    )
    cat_q = _apply_complaint_filters(
        cat_q, start_date, end_date, department_id, joined_category=True
    )
    cat_rows = cat_q.group_by("cat_name").order_by(func.count(Complaint.id).desc()).all()
    complaints_by_category = [
        {"label": name, "count": int(cnt)} for name, cnt in cat_rows
    ]

    # 6. Complaints by department
    dept_q = (
        db.query(
            func.coalesce(Department.department_name, "Unassigned Department").label("dept_name"),
            func.count(Complaint.id),
        )
        .outerjoin(Category, Complaint.category_id == Category.id)
        .outerjoin(Department, Category.department_id == Department.id)
    )
    dept_q = _apply_complaint_filters(
        dept_q, start_date, end_date, department_id, joined_category=True
    )
    dept_rows = dept_q.group_by("dept_name").order_by(func.count(Complaint.id).desc()).all()
    complaints_by_department = [
        {"label": name, "count": int(cnt)} for name, cnt in dept_rows
    ]

    # 7. Monthly submissions & resolutions
    sub_month_expr = func.date_format(Complaint.created_at, "%Y-%m")
    sub_q = db.query(sub_month_expr.label("m"), func.count(Complaint.id))
    sub_q = _apply_complaint_filters(sub_q, start_date, end_date, department_id)
    sub_rows = sub_q.filter(Complaint.created_at.isnot(None)).group_by("m").all()

    res_month_expr = func.date_format(Complaint.resolved_at, "%Y-%m")
    res_q = db.query(res_month_expr.label("m"), func.count(Complaint.id)).filter(
        Complaint.status == ComplaintStatus.RESOLVED,
        Complaint.resolved_at.isnot(None),
    )
    if department_id is not None:
        res_q = res_q.join(Category, Complaint.category_id == Category.id).filter(
            Category.department_id == department_id
        )
    if start_date is not None:
        res_q = res_q.filter(
            Complaint.resolved_at >= datetime.combine(start_date, time.min)
        )
    if end_date is not None:
        res_q = res_q.filter(
            Complaint.resolved_at <= datetime.combine(end_date, time.max)
        )
    res_rows = res_q.group_by("m").all()

    sub_map = {m: int(c) for m, c in sub_rows if m}
    res_map = {m: int(c) for m, c in res_rows if m}
    all_months = sorted(set(sub_map.keys()) | set(res_map.keys()))
    monthly_trends = [
        {
            "month": m,
            "submitted_count": sub_map.get(m, 0),
            "resolved_count": res_map.get(m, 0),
        }
        for m in all_months
    ]

    # 8. Department performance
    perf_join_cond = Complaint.category_id == Category.id
    perf_q = (
        db.query(
            Department.id,
            Department.department_name,
            func.count(Complaint.id).label("total_c"),
            func.coalesce(
                func.sum(case((Complaint.status == ComplaintStatus.RESOLVED, 1), else_=0)), 0
            ).label("resolved_c"),
            func.coalesce(
                func.sum(
                    case(
                        (
                            Complaint.status.in_([
                                ComplaintStatus.SUBMITTED,
                                ComplaintStatus.ASSIGNED,
                                ComplaintStatus.IN_PROGRESS,
                                ComplaintStatus.REOPENED,
                            ]),
                            1,
                        ),
                        else_=0,
                    )
                ),
                0,
            ).label("pending_c"),
            func.avg(
                case(
                    (
                        (Complaint.status == ComplaintStatus.RESOLVED)
                        & (Complaint.resolved_at.isnot(None)),
                        func.timestampdiff(
                            literal_column("SECOND"), Complaint.created_at, Complaint.resolved_at
                        ) / 3600.0,
                    ),
                    else_=None,
                )
            ).label("avg_hrs"),
        )
        .outerjoin(Category, Category.department_id == Department.id)
        .outerjoin(Complaint, perf_join_cond)
    )
    if department_id is not None:
        perf_q = perf_q.filter(Department.id == department_id)
    if start_date is not None:
        perf_q = perf_q.filter(
            or_(
                Complaint.id.is_(None),
                Complaint.created_at >= datetime.combine(start_date, time.min),
            )
        )
    if end_date is not None:
        perf_q = perf_q.filter(
            or_(
                Complaint.id.is_(None),
                Complaint.created_at <= datetime.combine(end_date, time.max),
            )
        )
    perf_rows = perf_q.group_by(Department.id, Department.department_name).order_by(Department.id.asc()).all()

    department_performance = []
    for dept_id, dept_name, total_c, resolved_c, pending_c, avg_hrs in perf_rows:
        total_int = int(total_c or 0)
        resolved_int = int(resolved_c or 0)
        rate = round((resolved_int / total_int) * 100.0, 2) if total_int > 0 else 0.0
        department_performance.append({
            "department_id": dept_id,
            "department_name": dept_name,
            "total_complaints": total_int,
            "resolved_complaints": resolved_int,
            "pending_complaints": int(pending_c or 0),
            "resolution_rate_percent": rate,
            "avg_resolution_hours": round(float(avg_hrs), 2) if avg_hrs is not None else None,
        })

    avg_res = comp_stats.avg_resolution_hours
    return {
        "summary": {
            "total_users": int(user_stats.total_users or 0),
            "total_citizens": int(user_stats.total_citizens or 0),
            "total_municipal_staff": int(user_stats.total_municipal_staff or 0),
            "pending_approvals": int(user_stats.pending_approvals or 0),
            "total_complaints": int(comp_stats.total_complaints or 0),
            "submitted_complaints": int(comp_stats.submitted_complaints or 0),
            "assigned_complaints": int(comp_stats.assigned_complaints or 0),
            "in_progress_complaints": int(comp_stats.in_progress_complaints or 0),
            "resolved_complaints": int(comp_stats.resolved_complaints or 0),
            "rejected_complaints": int(comp_stats.rejected_complaints or 0),
            "reopened_complaints": int(comp_stats.reopened_complaints or 0),
            "high_priority_complaints": int(comp_stats.high_priority_complaints or 0),
            "average_resolution_hours": round(float(avg_res), 2) if avg_res is not None else None,
        },
        "complaints_by_status": complaints_by_status,
        "complaints_by_category": complaints_by_category,
        "complaints_by_department": complaints_by_department,
        "complaints_by_priority": complaints_by_priority,
        "monthly_trends": monthly_trends,
        "department_performance": department_performance,
    }


def list_admin_users(
    db: Session,
    role: Optional[UserRole] = None,
    verification_status: Optional[VerificationStatus] = None,
    department_id: Optional[int] = None,
) -> List[User]:
    query = db.query(User)
    if role is not None:
        query = query.filter(User.role == role)
    if verification_status is not None:
        query = query.filter(User.verification_status == verification_status)
    if department_id is not None:
        query = query.filter(User.department_id == department_id)
    return query.order_by(User.created_at.desc(), User.id.desc()).all()


def list_admin_complaints(
    db: Session,
    status_filter: Optional[ComplaintStatus] = None,
    priority_filter: Optional[ComplaintPriority] = None,
    department_id: Optional[int] = None,
    category_id: Optional[int] = None,
    search: Optional[str] = None,
) -> List[dict]:
    query = (
        db.query(Complaint)
        .options(
            joinedload(Complaint.citizen),
            joinedload(Complaint.category).joinedload(Category.department),
            joinedload(Complaint.assignments).joinedload(Assignment.staff),
        )
    )
    if status_filter is not None:
        query = query.filter(Complaint.status == status_filter)
    if priority_filter is not None:
        query = query.filter(Complaint.priority == priority_filter)
    if category_id is not None:
        query = query.filter(Complaint.category_id == category_id)
    if department_id is not None:
        query = query.join(Category, Complaint.category_id == Category.id).filter(
            Category.department_id == department_id
        )
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.complaint_number.ilike(term),
                Complaint.title.ilike(term),
                Complaint.address.ilike(term),
            )
        )

    rows = query.order_by(Complaint.created_at.desc(), Complaint.id.desc()).all()
    results = []
    for c in rows:
        active_assign = next(
            (
                a
                for a in sorted(c.assignments, key=lambda x: x.id, reverse=True)
                if a.assignment_status != AssignmentStatus.CANCELLED
            ),
            None,
        )
        results.append({
            "id": c.id,
            "complaint_number": c.complaint_number,
            "title": c.title,
            "citizen_id": c.citizen_id,
            "citizen_name": c.citizen.full_name if c.citizen else None,
            "category_id": c.category_id,
            "category_name": c.category.category_name if c.category else None,
            "department_id": c.category.department_id if c.category else None,
            "department_name": (
                c.category.department.department_name
                if c.category and c.category.department
                else None
            ),
            "priority": c.priority,
            "status": c.status,
            "duplicate_of_id": c.duplicate_of_id,
            "assigned_staff_name": (
                active_assign.staff.full_name
                if active_assign and active_assign.staff
                else None
            ),
            "created_at": c.created_at,
            "resolved_at": c.resolved_at,
        })
    return results

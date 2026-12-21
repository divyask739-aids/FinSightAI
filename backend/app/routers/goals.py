from datetime import date, datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from dateutil.relativedelta import relativedelta
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user

router = APIRouter(prefix="/api/goals", tags=["goals"])


def _monthly_net_savings(db: Session, user_id: int, months: int = 3) -> Optional[float]:
    """Average monthly net savings over the last `months` months (including current)."""
    today = date.today()
    start_month = (today.replace(day=1) - relativedelta(months=months - 1))
    # fetch income and expenses in range
    rows = (
        db.query(models.Transaction.type, func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(models.Transaction.user_id == user_id, models.Transaction.date >= start_month)
        .group_by(models.Transaction.type)
        .all()
    )
    totals = {t: float(a) for t, a in rows}
    income = totals.get(models.TransactionType.income, 0.0)
    expenses = totals.get(models.TransactionType.expense, 0.0)
    net = income - expenses
    # Only return if there is some data
    if income == 0 and expenses == 0:
        return None
    return net / months


def enrich_goal(db: Session, user_id: int, goal: models.SavingsGoal) -> schemas.GoalOut:
    target = float(goal.target_amount)
    current = float(goal.current_amount)
    remaining = max(target - current, 0.0)
    progress = min((current / target * 100) if target > 0 else 0.0, 999.0)
    is_completed = current >= target

    estimated_completion_date = None
    if not is_completed and remaining > 0:
        avg_monthly = _monthly_net_savings(db, user_id, months=3)
        if avg_monthly and avg_monthly > 0:
            months_needed = remaining / avg_monthly
            # cap to reasonable range
            if months_needed <= 600:
                estimated_completion_date = date.today() + relativedelta(days=int(months_needed * 30.44))

    return schemas.GoalOut(
        id=goal.id,
        user_id=goal.user_id,
        name=goal.name,
        target_amount=target,
        current_amount=current,
        target_date=goal.target_date,
        color=goal.color,
        progress_percent=round(min(progress, 100.0), 2),
        remaining_amount=round(remaining, 2),
        is_completed=is_completed,
        estimated_completion_date=estimated_completion_date,
        created_at=goal.created_at,
        updated_at=goal.updated_at,
    )


@router.get("", response_model=List[schemas.GoalOut])
def list_goals(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    goals = (
        db.query(models.SavingsGoal)
        .filter(models.SavingsGoal.user_id == current_user.id)
        .order_by(models.SavingsGoal.target_date.asc())
        .all()
    )
    return [enrich_goal(db, current_user.id, g) for g in goals]


@router.post("", response_model=schemas.GoalOut, status_code=201)
def create_goal(
    payload: schemas.GoalCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    goal = models.SavingsGoal(user_id=current_user.id, **payload.model_dump())
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return enrich_goal(db, current_user.id, goal)


@router.put("/{goal_id}", response_model=schemas.GoalOut)
def update_goal(
    goal_id: int,
    payload: schemas.GoalUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    goal = (
        db.query(models.SavingsGoal)
        .filter(models.SavingsGoal.id == goal_id, models.SavingsGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(goal, k, v)
    db.commit()
    db.refresh(goal)
    return enrich_goal(db, current_user.id, goal)


@router.delete("/{goal_id}", status_code=204)
def delete_goal(
    goal_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    goal = (
        db.query(models.SavingsGoal)
        .filter(models.SavingsGoal.id == goal_id, models.SavingsGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    db.delete(goal)
    db.commit()
    return None

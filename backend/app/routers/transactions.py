from datetime import date
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc

from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user


router = APIRouter(
    prefix="/api/transactions",
    tags=["transactions"]
)


# GET ALL TRANSACTIONS
@router.get("", response_model=List[schemas.TransactionOut])
def list_transactions(
    type: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort: str = Query(default="date_desc"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id
    )

    # Filter by transaction type
    if type in {"income", "expense"}:
        query = query.filter(
            models.Transaction.type == type
        )

    # Filter by category
    if category:
        query = query.filter(
            models.Transaction.category == category
        )

    # Search transactions
    if search and search.strip():
        like = f"%{search.strip()}%"

        query = query.filter(
            or_(
                models.Transaction.description.ilike(like),
                models.Transaction.notes.ilike(like),
                models.Transaction.category.ilike(like),
            )
        )

    # Filter by date range
    if start_date:
        query = query.filter(
            models.Transaction.date >= start_date
        )

    if end_date:
        query = query.filter(
            models.Transaction.date <= end_date
        )

    # Sort transactions
    if sort == "date_asc":
        query = query.order_by(
            asc(models.Transaction.date),
            asc(models.Transaction.id)
        )

    elif sort == "amount_desc":
        query = query.order_by(
            desc(models.Transaction.amount),
            desc(models.Transaction.date)
        )

    elif sort == "amount_asc":
        query = query.order_by(
            asc(models.Transaction.amount),
            desc(models.Transaction.date)
        )

    else:
        query = query.order_by(
            desc(models.Transaction.date),
            desc(models.Transaction.id)
        )

    return query.all()


# CREATE TRANSACTION
@router.post(
    "",
    response_model=schemas.TransactionOut,
    status_code=201
)
def create_transaction(
    payload: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = models.Transaction(
        user_id=current_user.id,
        **payload.model_dump()
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction


# GET SINGLE TRANSACTION
@router.get(
    "/{transaction_id}",
    response_model=schemas.TransactionOut
)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found."
        )

    return transaction


# UPDATE TRANSACTION
@router.put(
    "/{transaction_id}",
    response_model=schemas.TransactionOut
)
def update_transaction(
    transaction_id: int,
    payload: schemas.TransactionUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found."
        )

    update_data = payload.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(transaction, key, value)

    db.commit()
    db.refresh(transaction)

    return transaction


# DELETE TRANSACTION
@router.delete(
    "/{transaction_id}",
    status_code=204
)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found."
        )

    db.delete(transaction)
    db.commit()

    return None
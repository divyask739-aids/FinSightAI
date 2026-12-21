"""
Seed the database with a demo user and sample financial data.
Run from the backend directory:
    python -m app.seed
"""
from datetime import date, timedelta
import random
from .database import Base, engine, SessionLocal
from . import models
from .auth import get_password_hash

random.seed(42)


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(models.User).filter(models.User.email == "demo@finsight.ai").first()
        if existing:
            print("Demo user already exists (demo@finsight.ai). Skipping seed.")
            return

        user = models.User(
            name="Alex Morgan",
            email="demo@finsight.ai",
            hashed_password=get_password_hash("demo123"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        today = date.today()

        def add_months(d: date, delta: int) -> date:
            m = d.month - 1 + delta
            y = d.year + m // 12
            m = m % 12 + 1
            day = min(d.day, 28)
            return date(y, m, day)

        # Generate 6 months of transactions
        categories_expense = [
            ("Food", 18, 45),
            ("Transportation", 8, 25),
            ("Shopping", 25, 120),
            ("Entertainment", 10, 40),
            ("Healthcare", 20, 80),
            ("Housing", 900, 900),
            ("Utilities", 80, 160),
            ("Education", 30, 90),
            ("Travel", 50, 200),
        ]
        income_sources = [("Salary", 4200, 4200), ("Freelance", 300, 900)]

        txs = []
        for i in range(5, -1, -1):
            month_date = add_months(today.replace(day=1), -i)
            y, m = month_date.year, month_date.month
            # income
            for cat, lo, hi in income_sources:
                if cat == "Freelance" and random.random() < 0.3:
                    continue
                amount = round(random.uniform(lo, hi), 2)
                day = 1 if cat == "Salary" else random.randint(5, 25)
                txs.append(models.Transaction(
                    user_id=user.id, amount=amount, type=models.TransactionType.income,
                    category=cat, description=f"{cat} payment", date=date(y, m, min(day, 28)),
                    notes="Monthly income" if cat == "Salary" else "Side project"
                ))
            # expenses
            for cat, lo, hi in categories_expense:
                # number of transactions per category
                count = 1 if cat in ("Housing", "Utilities") else random.randint(2, 5)
                for k in range(count):
                    amount = round(random.uniform(lo, hi), 2)
                    # make some months higher in shopping/food for trend
                    if i <= 1 and cat in ("Shopping", "Food"):
                        amount = round(amount * random.uniform(1.1, 1.4), 2)
                    day = random.randint(1, 28)
                    desc_map = {
                        "Food": ["Grocery store", "Cafe lunch", "Dinner out", "Snacks"],
                        "Transportation": ["Metro card", "Ride share", "Fuel", "Bus pass"],
                        "Shopping": ["Clothing", "Electronics accessory", "Home goods", "Online order"],
                        "Entertainment": ["Movie tickets", "Streaming sub", "Concert", "Games"],
                        "Healthcare": ["Pharmacy", "Clinic visit", "Vitamins"],
                        "Housing": ["Rent payment"],
                        "Utilities": ["Electricity bill", "Internet bill"],
                        "Education": ["Course fee", "Books", "Workshop"],
                        "Travel": ["Weekend trip", "Train tickets", "Hotel booking"],
                    }
                    txs.append(models.Transaction(
                        user_id=user.id, amount=amount, type=models.TransactionType.expense,
                        category=cat, description=random.choice(desc_map.get(cat, [cat])),
                        date=date(y, m, day),
                        notes=None
                    ))

        # Add an unusually large expense in current month for anomaly demo
        txs.append(models.Transaction(
            user_id=user.id, amount=650.00, type=models.TransactionType.expense,
            category="Shopping", description="Laptop accessory bundle",
            date=today.replace(day=min(today.day, 28)),
            notes="One-time purchase"
        ))

        db.add_all(txs)

        # Budgets for current month
        budgets = [
            ("Food", 500), ("Transportation", 200), ("Shopping", 400),
            ("Entertainment", 150), ("Utilities", 250), ("Healthcare", 200),
        ]
        for cat, limit in budgets:
            db.add(models.Budget(
                user_id=user.id, category=cat, month=today.month, year=today.year, limit_amount=float(limit)
            ))

        # Goals
        db.add_all([
            models.SavingsGoal(user_id=user.id, name="Emergency Fund", target_amount=5000, current_amount=2350,
                               target_date=add_months(today, 6), color="#10b981"),
            models.SavingsGoal(user_id=user.id, name="Vacation Trip", target_amount=2000, current_amount=800,
                               target_date=add_months(today, 4), color="#38bdf8"),
            models.SavingsGoal(user_id=user.id, name="New Laptop", target_amount=1500, current_amount=1200,
                               target_date=add_months(today, 2), color="#a78bfa"),
        ])

        db.commit()
        print("Seed complete.")
        print("Demo login: demo@finsight.ai / demo123")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

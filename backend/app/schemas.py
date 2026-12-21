from datetime import date, datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator

TransactionType = Literal["income", "expense"]

CATEGORIES = [
    "Food",
    "Transportation",
    "Shopping",
    "Education",
    "Entertainment",
    "Healthcare",
    "Housing",
    "Utilities",
    "Travel",
    "Salary",
    "Freelance",
    "Other",
]


# ---------- Auth ----------
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Transactions ----------
class TransactionBase(BaseModel):
    amount: float = Field(gt=0)
    type: TransactionType
    category: str
    description: str = Field(min_length=1, max_length=255)
    date: date
    notes: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if v not in CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(CATEGORIES)}")
        return v


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(BaseModel):
    amount: Optional[float] = Field(default=None, gt=0)
    type: Optional[TransactionType] = None
    category: Optional[str] = None
    description: Optional[str] = Field(default=None, min_length=1, max_length=255)
    date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(CATEGORIES)}")
        return v


class TransactionOut(TransactionBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ---------- Budgets ----------
class BudgetBase(BaseModel):
    category: str
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2000, le=2100)
    limit_amount: float = Field(gt=0)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if v not in CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(CATEGORIES)}")
        return v


class BudgetCreate(BudgetBase):
    pass


class BudgetUpdate(BaseModel):
    category: Optional[str] = None
    month: Optional[int] = Field(default=None, ge=1, le=12)
    year: Optional[int] = Field(default=None, ge=2000, le=2100)
    limit_amount: Optional[float] = Field(default=None, gt=0)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(CATEGORIES)}")
        return v


class BudgetOut(BudgetBase):
    id: int
    user_id: int
    spent_amount: float = 0
    remaining_amount: float = 0
    utilization_percent: float = 0
    status: str = "ok"  # ok, warning, exceeded
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ---------- Savings Goals ----------
class GoalBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    target_amount: float = Field(gt=0)
    current_amount: float = Field(ge=0, default=0)
    target_date: date
    color: str = Field(default="#10b981", max_length=20)

    @field_validator("current_amount")
    @classmethod
    def current_not_excessive(cls, v: float) -> float:
        # allow over-saving but keep sane
        if v > 10_000_000_000:
            raise ValueError("Amount too large")
        return v


class GoalCreate(GoalBase):
    pass


class GoalUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    target_amount: Optional[float] = Field(default=None, gt=0)
    current_amount: Optional[float] = Field(default=None, ge=0)
    target_date: Optional[date] = None
    color: Optional[str] = Field(default=None, max_length=20)


class GoalOut(GoalBase):
    id: int
    user_id: int
    progress_percent: float = 0
    remaining_amount: float = 0
    is_completed: bool = False
    estimated_completion_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ---------- Dashboard / Insights ----------
class CategorySpend(BaseModel):
    category: str
    amount: float
    percentage: float


class MonthlyPoint(BaseModel):
    month: str
    income: float
    expenses: float
    savings: float


class InsightItem(BaseModel):
    id: str
    type: str  # pattern, anomaly, prediction, suggestion, health
    severity: str  # info, positive, warning, critical
    title: str
    message: str
    explanation: str
    metric: Optional[str] = None
    value: Optional[float] = None


class DashboardSummary(BaseModel):
    total_income: float
    total_expenses: float
    available_balance: float
    total_savings: float
    savings_rate: float
    budget_utilization: float
    month: int
    year: int
    transaction_count: int


class DashboardResponse(BaseModel):
    summary: DashboardSummary
    monthly_trend: List[MonthlyPoint]
    category_breakdown: List[CategorySpend]
    weekly_spending: List[dict]
    recent_transactions: List[TransactionOut]
    budgets: List[BudgetOut]
    goals: List[GoalOut]
    insights: List[InsightItem]


class PredictionResponse(BaseModel):
    predicted_month_end_expenses: float
    current_month_expenses: float
    daily_average: float
    days_remaining: int
    confidence: str  # low, medium, high
    method: str
    explanation: str
    history: List[dict]


class ReportSummary(BaseModel):
    month: int
    year: int
    total_income: float
    total_expenses: float
    net_savings: float
    savings_rate: float
    category_breakdown: List[CategorySpend]
    budget_performance: List[dict]
    top_expenses: List[TransactionOut]
    insights: List[InsightItem]

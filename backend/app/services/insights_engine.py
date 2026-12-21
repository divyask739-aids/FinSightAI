from datetime import date, timedelta
from typing import List, Dict, Any
import math
from sqlalchemy.orm import Session
from sqlalchemy import func
from .. import models
from .analytics import month_range, get_month_totals, get_category_expenses, get_monthly_trend
import calendar

try:
    import numpy as np
    from sklearn.linear_model import LinearRegression
    HAS_SKLEARN = True
except Exception:
    HAS_SKLEARN = False


def _pct_change(current: float, previous: float) -> float | None:
    if previous == 0:
        return None
    return ((current - previous) / previous) * 100


def generate_insights(db: Session, user_id: int, year: int, month: int) -> List[Dict[str, Any]]:
    insights: List[Dict[str, Any]] = []
    start, end = month_range(year, month)

    # Previous month
    prev_month = month - 1 or 12
    prev_year = year if month > 1 else year - 1

    totals = get_month_totals(db, user_id, year, month)
    prev_totals = get_month_totals(db, user_id, prev_year, prev_month)
    income = totals["income"]
    expenses = totals["expense"]
    prev_expenses = prev_totals["expense"]
    prev_income = prev_totals["income"]

    category_breakdown = get_category_expenses(db, user_id, year, month)
    tx_count = (
        db.query(func.count(models.Transaction.id))
        .filter(models.Transaction.user_id == user_id, models.Transaction.date >= start, models.Transaction.date < end)
        .scalar()
    ) or 0

    # --- No data case ---
    if tx_count == 0:
        insights.append({
            "id": "no-data",
            "type": "pattern",
            "severity": "info",
            "title": "No transactions yet for this month",
            "message": "Add income and expense transactions to unlock personalized insights.",
            "explanation": "Insights are generated from your actual transaction history. Once you record activity for this month, FinSight AI will analyze patterns, detect anomalies, and forecast spending.",
            "metric": "transactions",
            "value": 0,
        })
        return insights

    # --- Pattern: top spending category ---
    if category_breakdown:
        top = category_breakdown[0]
        insights.append({
            "id": "top-category",
            "type": "pattern",
            "severity": "info",
            "title": f"Top spending category: {top['category']}",
            "message": f"You spent ${top['amount']:,.2f} on {top['category']} this month ({top['percentage']:.1f}% of total expenses).",
            "explanation": f"Calculated by summing all expense transactions in {calendar.month_name[month]} {year} and ranking categories by total amount.",
            "metric": "category_share",
            "value": top["percentage"],
        })

    # --- Pattern: month-over-month expense change ---
    change = _pct_change(expenses, prev_expenses)
    if change is not None:
        direction = "increased" if change > 0 else "decreased" if change < 0 else "stayed the same"
        severity = "warning" if change > 15 else "positive" if change < -5 else "info"
        insights.append({
            "id": "mom-expense",
            "type": "pattern",
            "severity": severity,
            "title": f"Expenses {direction} vs last month",
            "message": f"Your expenses are {abs(change):.1f}% {'higher' if change > 0 else 'lower' if change < 0 else 'the same as'} than {calendar.month_name[prev_month]} ({'$'+format(prev_expenses, ',.2f')} → ${expenses:,.2f}).",
            "explanation": f"Compares total expense transactions recorded in {calendar.month_name[month]} {year} against {calendar.month_name[prev_year]} {prev_year}.",
            "metric": "mom_change_percent",
            "value": round(change, 2),
        })
    else:
        insights.append({
            "id": "mom-expense-baseline",
            "type": "pattern",
            "severity": "info",
            "title": "No previous-month baseline yet",
            "message": f"You've spent ${expenses:,.2f} so far in {calendar.month_name[month]}.",
            "explanation": "Month-over-month comparison will appear once there is expense data in the previous month.",
            "metric": "current_expenses",
            "value": round(expenses, 2),
        })

    # --- Pattern: category trend vs previous month ---
    prev_categories = {c["category"]: c["amount"] for c in get_category_expenses(db, user_id, prev_year, prev_month)}
    for cat in category_breakdown[:3]:
        prev_amt = prev_categories.get(cat["category"])
        if prev_amt and prev_amt > 0:
            cat_change = ((cat["amount"] - prev_amt) / prev_amt) * 100
            if abs(cat_change) >= 20:
                insights.append({
                    "id": f"cat-trend-{cat['category'].lower()}",
                    "type": "pattern",
                    "severity": "warning" if cat_change > 0 else "positive",
                    "title": f"{cat['category']} spending {'up' if cat_change > 0 else 'down'} {abs(cat_change):.0f}%",
                    "message": f"{cat['category']} changed from ${prev_amt:,.2f} last month to ${cat['amount']:,.2f} this month.",
                    "explanation": "Based on comparing category totals between the current and previous month. Changes above 20% are highlighted.",
                    "metric": "category_change_percent",
                    "value": round(cat_change, 2),
                })
                break  # keep it focused

    # --- Anomaly detection: unusually large transactions ---
    # Use user's historical expense amounts (all time before end of this month) for baseline
    historical_amounts = [
        float(r[0])
        for r in db.query(models.Transaction.amount)
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date < end,
        )
        .all()
    ]
    anomalies = []
    if len(historical_amounts) >= 5:
        mean = sum(historical_amounts) / len(historical_amounts)
        variance = sum((x - mean) ** 2 for x in historical_amounts) / len(historical_amounts)
        std = math.sqrt(variance)
        threshold = mean + 2 * std
        # find this month's transactions above threshold
        month_txs = (
            db.query(models.Transaction)
            .filter(
                models.Transaction.user_id == user_id,
                models.Transaction.type == models.TransactionType.expense,
                models.Transaction.date >= start,
                models.Transaction.date < end,
            )
            .order_by(models.Transaction.amount.desc())
            .all()
        )
        for tx in month_txs:
            if tx.amount > threshold and std > 0:
                anomalies.append(tx)
        if anomalies:
            top_anom = anomalies[0]
            insights.append({
                "id": "anomaly-transaction",
                "type": "anomaly",
                "severity": "warning",
                "title": "Unusual expense detected",
                "message": f"'{top_anom.description}' (${top_anom.amount:,.2f}, {top_anom.category}) is significantly higher than your typical expense.",
                "explanation": f"Your average expense is ${mean:,.2f} with a standard deviation of ${std:,.2f}. This transaction exceeds the anomaly threshold of ${threshold:,.2f} (mean + 2×std) based on {len(historical_amounts)} historical expense records.",
                "metric": "anomaly_threshold",
                "value": round(threshold, 2),
            })
        else:
            insights.append({
                "id": "anomaly-none",
                "type": "anomaly",
                "severity": "positive",
                "title": "No unusual expenses detected",
                "message": "This month's expenses are within your normal spending range.",
                "explanation": f"No expense exceeded the anomaly threshold of ${threshold:,.2f} (mean ${mean:,.2f} + 2×std ${std:,.2f}) calculated from {len(historical_amounts)} historical records.",
                "metric": "anomaly_threshold",
                "value": round(threshold, 2),
            })
    else:
        insights.append({
            "id": "anomaly-insufficient",
            "type": "anomaly",
            "severity": "info",
            "title": "Anomaly detection needs more history",
            "message": "Record at least 5 expense transactions to enable unusual-spending detection.",
            "explanation": f"Anomaly detection uses your historical expense mean and standard deviation. You currently have {len(historical_amounts)} expense record(s).",
            "metric": "history_count",
            "value": len(historical_amounts),
        })

    # --- Prediction: end-of-month expenses ---
    prediction = predict_month_end(db, user_id, year, month)
    insights.append({
        "id": "prediction-month-end",
        "type": "prediction",
        "severity": "info" if prediction["confidence"] != "low" else "info",
        "title": "Estimated month-end expenses",
        "message": f"At your current pace, you're on track to spend about ${prediction['predicted_month_end_expenses']:,.2f} by month end.",
        "explanation": prediction["explanation"],
        "metric": "predicted_month_end",
        "value": prediction["predicted_month_end_expenses"],
    })

    # --- Savings / budget suggestions ---
    savings_rate = ((income - expenses) / income * 100) if income > 0 else None
    if savings_rate is not None:
        if savings_rate < 20:
            # find a discretionary category to suggest trimming
            discretionary = ["Shopping", "Entertainment", "Travel", "Food"]
            target = None
            for name in discretionary:
                for c in category_breakdown:
                    if c["category"] == name and c["amount"] > 0:
                        target = c
                        break
                if target:
                    break
            if target:
                suggested_cut = round(target["amount"] * 0.15, 2)
                insights.append({
                    "id": "suggestion-cut",
                    "type": "suggestion",
                    "severity": "warning",
                    "title": f"Opportunity to save more in {target['category']}",
                    "message": f"Reducing {target['category']} by 15% would save about ${suggested_cut:,.2f} this month.",
                    "explanation": f"Your savings rate is {savings_rate:.1f}%. A common guideline is 20%+. This suggestion is based on your actual {target['category']} spending of ${target['amount']:,.2f}.",
                    "metric": "suggested_savings",
                    "value": suggested_cut,
                })
            else:
                insights.append({
                    "id": "suggestion-savings-rate",
                    "type": "suggestion",
                    "severity": "warning",
                    "title": "Savings rate is below 20%",
                    "message": f"Your current savings rate is {savings_rate:.1f}%. Consider setting a category budget to improve it.",
                    "explanation": "Savings rate = (income - expenses) / income. Based on your recorded income and expenses for this month.",
                    "metric": "savings_rate",
                    "value": round(savings_rate, 2),
                })
        else:
            insights.append({
                "id": "suggestion-healthy-savings",
                "type": "suggestion",
                "severity": "positive",
                "title": "Healthy savings rate",
                "message": f"You're saving {savings_rate:.1f}% of your income this month. Keep it up.",
                "explanation": "Savings rate = (income - expenses) / income. A rate of 20% or higher is generally considered healthy.",
                "metric": "savings_rate",
                "value": round(savings_rate, 2),
            })
    elif expenses > 0:
        insights.append({
            "id": "suggestion-no-income",
            "type": "suggestion",
            "severity": "info",
            "title": "Record income to track savings rate",
            "message": "You've recorded expenses but no income this month, so savings rate can't be calculated.",
            "explanation": "Savings rate requires both income and expense records for the same period.",
            "metric": "savings_rate",
            "value": None,
        })

    # --- Budget adherence health ---
    budgets = (
        db.query(models.Budget)
        .filter(models.Budget.user_id == user_id, models.Budget.year == year, models.Budget.month == month)
        .all()
    )
    if budgets:
        over = []
        for b in budgets:
            spent = sum(
                float(t.amount)
                for t in db.query(models.Transaction)
                .filter(
                    models.Transaction.user_id == user_id,
                    models.Transaction.type == models.TransactionType.expense,
                    models.Transaction.category == b.category,
                    models.Transaction.date >= start,
                    models.Transaction.date < end,
                )
                .all()
            )
            if spent > float(b.limit_amount):
                over.append((b.category, spent, float(b.limit_amount)))
        if over:
            names = ", ".join(o[0] for o in over[:3])
            insights.append({
                "id": "budget-over",
                "type": "health",
                "severity": "critical",
                "title": "Budget limit exceeded",
                "message": f"You've exceeded your budget in: {names}.",
                "explanation": "Compares actual expense totals per budgeted category against the limits you set for this month.",
                "metric": "budgets_exceeded",
                "value": len(over),
            })
        else:
            insights.append({
                "id": "budget-ok",
                "type": "health",
                "severity": "positive",
                "title": "Budgets on track",
                "message": f"All {len(budgets)} budget(s) for this month are within their limits.",
                "explanation": "Compares actual expense totals per budgeted category against the limits you set for this month.",
                "metric": "budgets_exceeded",
                "value": 0,
            })

    # --- Spending consistency (coefficient of variation on daily spend) ---
    daily_rows = (
        db.query(models.Transaction.date, func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .group_by(models.Transaction.date)
        .all()
    )
    if len(daily_rows) >= 4:
        values = [float(a) for _, a in daily_rows]
        mean_d = sum(values) / len(values)
        std_d = math.sqrt(sum((x - mean_d) ** 2 for x in values) / len(values))
        cv = (std_d / mean_d * 100) if mean_d > 0 else 0
        label = "consistent" if cv < 60 else "moderately variable" if cv < 120 else "highly variable"
        severity = "positive" if cv < 60 else "info" if cv < 120 else "warning"
        insights.append({
            "id": "consistency",
            "type": "health",
            "severity": severity,
            "title": f"Spending is {label}",
            "message": f"Your daily spending variability is {cv:.0f}% (coefficient of variation) across {len(values)} active spending days.",
            "explanation": "Calculated as (standard deviation / mean) of daily expense totals for days with spending. Lower values indicate steadier spending habits.",
            "metric": "spending_cv",
            "value": round(cv, 2),
        })

    # cap to a reasonable number
    return insights[:10]


def predict_month_end(db: Session, user_id: int, year: int, month: int) -> Dict[str, Any]:
    today = date.today()
    start, end = month_range(year, month)
    # days in month
    last_day = (end - timedelta(days=1)).day

    # current month expenses
    current_expenses = float(
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .scalar() or 0.0
    )

    # determine how many days have elapsed in the target month
    if today.year == year and today.month == month:
        days_elapsed = max(today.day, 1)
        days_remaining = max(last_day - today.day, 0)
    elif (year, month) < (today.year, today.month):
        # past month - prediction is just the actual
        days_elapsed = last_day
        days_remaining = 0
    else:
        # future month
        days_elapsed = 0
        days_remaining = last_day

    daily_average = (current_expenses / days_elapsed) if days_elapsed > 0 else 0.0

    # Gather historical monthly totals for ML/statistical fallback
    trend = get_monthly_trend(db, user_id, months=6)
    # exclude current month from "completed" history for model; but keep for context
    historical_totals = []
    for p in trend:
        # parse "Mon YYYY"
        try:
            parts = p["month"].split()
            m_num = list(calendar.month_abbr).index(parts[0])
            y_num = int(parts[1])
            if (y_num, m_num) < (year, month) and (p["income"] > 0 or p["expenses"] > 0):
                historical_totals.append({"year": y_num, "month": m_num, "expenses": p["expenses"]})
        except Exception:
            continue

    method = "daily_average"
    confidence = "low"
    predicted = current_expenses

    if days_remaining == 0:
        predicted = current_expenses
        method = "actual (month complete)"
        confidence = "high"
        explanation = f"The month is complete. Total recorded expenses are ${current_expenses:,.2f}."
    elif days_elapsed == 0:
        # future month - use historical average if available
        if historical_totals:
            avg_hist = sum(h["expenses"] for h in historical_totals) / len(historical_totals)
            predicted = avg_hist
            method = "historical_average"
            confidence = "medium" if len(historical_totals) >= 3 else "low"
            explanation = f"No transactions recorded for this future month. Estimate is the average of {len(historical_totals)} previous month(s): ${avg_hist:,.2f}."
        else:
            predicted = 0.0
            method = "insufficient_data"
            confidence = "low"
            explanation = "No transaction history is available to estimate expenses for this month."
    else:
        # current month in progress
        pace_prediction = daily_average * last_day

        if len(historical_totals) >= 2 and HAS_SKLEARN:
            # Use linear regression on historical monthly totals to get a baseline,
            # then blend with pace. This is a simple hybrid.
            try:
                X = np.array(range(len(historical_totals))).reshape(-1, 1)
                y = np.array([h["expenses"] for h in historical_totals])
                model = LinearRegression()
                model.fit(X, y)
                next_index = np.array([[len(historical_totals)]])
                ml_pred = float(model.predict(next_index)[0])
                ml_pred = max(ml_pred, 0.0)
                # blend: weight pace more as month progresses
                progress = days_elapsed / last_day
                predicted = pace_prediction * (0.5 + 0.4 * progress) + ml_pred * (0.5 - 0.4 * progress)
                method = "hybrid (daily pace + linear regression on monthly history)"
                confidence = "high" if len(historical_totals) >= 4 else "medium"
                explanation = (
                    f"Based on ${current_expenses:,.2f} spent over {days_elapsed} day(s) (daily average ${daily_average:,.2f}), "
                    f"the pace-based estimate is ${pace_prediction:,.2f}. A linear regression over {len(historical_totals)} prior month(s) "
                    f"suggests ${ml_pred:,.2f}. The blended estimate is ${predicted:,.2f}. This is an estimate, not a guarantee."
                )
            except Exception:
                predicted = pace_prediction
                method = "daily_average (ML fallback)"
                confidence = "medium" if days_elapsed >= 7 else "low"
                explanation = (
                    f"Based on ${current_expenses:,.2f} spent over {days_elapsed} day(s), your daily average is ${daily_average:,.2f}. "
                    f"Projected over {last_day} days, estimated month-end expenses are ${predicted:,.2f}. This is an estimate, not a guarantee."
                )
        elif len(historical_totals) >= 2:
            avg_hist = sum(h["expenses"] for h in historical_totals) / len(historical_totals)
            progress = days_elapsed / last_day
            predicted = pace_prediction * (0.5 + 0.4 * progress) + avg_hist * (0.5 - 0.4 * progress)
            method = "hybrid (daily pace + historical average)"
            confidence = "medium"
            explanation = (
                f"Based on ${current_expenses:,.2f} spent over {days_elapsed} day(s) (daily average ${daily_average:,.2f}), "
                f"pace-based estimate is ${pace_prediction:,.2f}. Historical average of {len(historical_totals)} month(s) is ${avg_hist:,.2f}. "
                f"Blended estimate: ${predicted:,.2f}. This is an estimate, not a guarantee."
            )
        else:
            predicted = pace_prediction
            method = "daily_average"
            confidence = "medium" if days_elapsed >= 7 else "low"
            explanation = (
                f"Based on ${current_expenses:,.2f} spent over {days_elapsed} day(s), your daily average is ${daily_average:,.2f}. "
                f"Projected over {last_day} days, estimated month-end expenses are ${predicted:,.2f}. "
                f"Add more months of history for a more robust prediction. This is an estimate, not a guarantee."
            )

    return {
        "predicted_month_end_expenses": round(max(predicted, 0.0), 2),
        "current_month_expenses": round(current_expenses, 2),
        "daily_average": round(daily_average, 2),
        "days_remaining": days_remaining,
        "confidence": confidence,
        "method": method,
        "explanation": explanation,
        "history": trend,
    }

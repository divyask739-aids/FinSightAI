from datetime import date
from io import BytesIO, StringIO
import csv
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from ..services.analytics import get_month_totals, get_category_expenses, month_range
from ..services.insights_engine import generate_insights
from .budgets import enrich_budget
import calendar

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _build_report(db: Session, user_id: int, year: int, month: int) -> dict:
    totals = get_month_totals(db, user_id, year, month)
    income = totals["income"]
    expenses = totals["expense"]
    net = income - expenses
    savings_rate = round((net / income * 100), 2) if income > 0 else 0.0
    categories = get_category_expenses(db, user_id, year, month)

    start, end = month_range(year, month)
    top_expenses = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.user_id == user_id,
            models.Transaction.type == models.TransactionType.expense,
            models.Transaction.date >= start,
            models.Transaction.date < end,
        )
        .order_by(desc(models.Transaction.amount))
        .limit(10)
        .all()
    )

    budgets = (
        db.query(models.Budget)
        .filter(models.Budget.user_id == user_id, models.Budget.month == month, models.Budget.year == year)
        .all()
    )
    budget_performance = []
    for b in budgets:
        eb = enrich_budget(db, user_id, b)
        budget_performance.append({
            "category": eb.category,
            "limit": eb.limit_amount,
            "spent": eb.spent_amount,
            "remaining": eb.remaining_amount,
            "utilization_percent": eb.utilization_percent,
            "status": eb.status,
        })

    insights = generate_insights(db, user_id, year, month)

    return {
        "month": month,
        "year": year,
        "month_name": calendar.month_name[month],
        "total_income": round(income, 2),
        "total_expenses": round(expenses, 2),
        "net_savings": round(net, 2),
        "savings_rate": savings_rate,
        "category_breakdown": categories,
        "budget_performance": budget_performance,
        "top_expenses": [schemas.TransactionOut.model_validate(t).model_dump() for t in top_expenses],
        "insights": insights,
    }


@router.get("/monthly")
def monthly_report(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    month = month or today.month
    year = year or today.year
    return _build_report(db, current_user.id, year, month)


@router.get("/monthly.csv")
def monthly_report_csv(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    month = month or today.month
    year = year or today.year
    report = _build_report(db, current_user.id, year, month)

    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["FinSight AI - Monthly Financial Report"])
    writer.writerow([f"Period", f"{report['month_name']} {report['year']}"])
    writer.writerow([])
    writer.writerow(["Summary"])
    writer.writerow(["Total Income", report["total_income"]])
    writer.writerow(["Total Expenses", report["total_expenses"]])
    writer.writerow(["Net Savings", report["net_savings"]])
    writer.writerow(["Savings Rate (%)", report["savings_rate"]])
    writer.writerow([])
    writer.writerow(["Category Breakdown"])
    writer.writerow(["Category", "Amount", "Percentage"])
    for c in report["category_breakdown"]:
        writer.writerow([c["category"], c["amount"], c["percentage"]])
    writer.writerow([])
    writer.writerow(["Budget Performance"])
    writer.writerow(["Category", "Limit", "Spent", "Remaining", "Utilization %", "Status"])
    for b in report["budget_performance"]:
        writer.writerow([b["category"], b["limit"], b["spent"], b["remaining"], b["utilization_percent"], b["status"]])
    writer.writerow([])
    writer.writerow(["Top Expenses"])
    writer.writerow(["Date", "Description", "Category", "Amount", "Notes"])
    for t in report["top_expenses"]:
        writer.writerow([t["date"], t["description"], t["category"], t["amount"], t.get("notes") or ""])

    output.seek(0)
    filename = f"finsight-report-{report['year']}-{report['month']:02d}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/monthly.pdf")
def monthly_report_pdf(
    month: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    today = date.today()
    month = month or today.month
    year = year or today.year
    report = _build_report(db, current_user.id, year, month)

    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.units import inch

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    story = []

    title_style = styles["Title"]
    title_style.textColor = colors.HexColor("#0f766e")
    story.append(Paragraph("FinSight AI — Monthly Financial Report", title_style))
    story.append(Paragraph(f"{report['month_name']} {report['year']}", styles["Heading2"]))
    story.append(Spacer(1, 0.15 * inch))

    # Summary
    story.append(Paragraph("Summary", styles["Heading3"]))
    summary_data = [
        ["Total Income", f"${report['total_income']:,.2f}"],
        ["Total Expenses", f"${report['total_expenses']:,.2f}"],
        ["Net Savings", f"${report['net_savings']:,.2f}"],
        ["Savings Rate", f"{report['savings_rate']:.2f}%"],
    ]
    t = Table(summary_data, colWidths=[2.5 * inch, 2.5 * inch])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f0fdfa")),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#134e4a")),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#f0fdfa"), colors.white]),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#99f6e4")),
    ]))
    story.append(t)
    story.append(Spacer(1, 0.2 * inch))

    # Category breakdown
    story.append(Paragraph("Category Breakdown", styles["Heading3"]))
    if report["category_breakdown"]:
        cat_data = [["Category", "Amount", "Share"]]
        for c in report["category_breakdown"]:
            cat_data.append([c["category"], f"${c['amount']:,.2f}", f"{c['percentage']:.1f}%"])
        ct = Table(cat_data, colWidths=[2.2 * inch, 1.5 * inch, 1.2 * inch])
        ct.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("PADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ]))
        story.append(ct)
    else:
        story.append(Paragraph("No expense data for this period.", styles["Normal"]))
    story.append(Spacer(1, 0.2 * inch))

    # Budget performance
    story.append(Paragraph("Budget Performance", styles["Heading3"]))
    if report["budget_performance"]:
        b_data = [["Category", "Limit", "Spent", "Remaining", "Utilization", "Status"]]
        for b in report["budget_performance"]:
            b_data.append([
                b["category"], f"${b['limit']:,.2f}", f"${b['spent']:,.2f}",
                f"${b['remaining']:,.2f}", f"{b['utilization_percent']:.1f}%", b["status"].upper()
            ])
        bt = Table(b_data, colWidths=[1.1*inch, 0.9*inch, 0.9*inch, 0.9*inch, 0.9*inch, 0.8*inch])
        bt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("PADDING", (0, 0), (-1, -1), 4),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ]))
        story.append(bt)
    else:
        story.append(Paragraph("No budgets set for this period.", styles["Normal"]))
    story.append(Spacer(1, 0.2 * inch))

    # Insights
    story.append(Paragraph("Key Insights", styles["Heading3"]))
    for ins in report["insights"][:6]:
        story.append(Paragraph(f"<b>{ins['title']}</b>: {ins['message']}", styles["Normal"]))
        story.append(Spacer(1, 0.05 * inch))

    doc.build(story)
    buffer.seek(0)
    filename = f"finsight-report-{report['year']}-{report['month']:02d}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )

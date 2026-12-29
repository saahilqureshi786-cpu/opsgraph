from backend.graph_service import build_dependency_graph
from fastapi import Query
from backend.simulation_service import simulate_disruption
from backend.disruption_service import match_disruption
from fastapi import FastAPI, HTTPException
from backend.database import fetch_all
from backend.ai_engine import extract_disruption
from backend.schemas import SupplierEmail
from ollama import ResponseError
from httpx import HTTPError
app = FastAPI(title="OpsGraph API")

from backend.schemas import ReviewDecision
from backend.review_service import (
    create_review,
    get_reviews,
    record_decision
)

@app.get("/")
def home():
    return {"message": "Welcome to OpsGraph"}
@app.get("/suppliers")
def get_suppliers():
    return fetch_all("SELECT * FROM suppliers ORDER BY id")
@app.get("/disruptions")
def get_disruptions():
    suppliers = get_suppliers()
    disruptions = []

    for supplier in suppliers:
        if supplier["status"] == "Delayed":
            disruptions.append(supplier)

    return disruptions
@app.get("/purchase-orders")
def get_purchase_orders():
    return fetch_all("SELECT * FROM purchase_orders ORDER BY id")

@app.get("/impact")
def analyze_impact():
    disruptions = get_disruptions()
    orders = get_purchase_orders()
    affected_orders = []

    for supplier in disruptions:
        for order in orders:
            if order["supplier_id"] == supplier["id"]:
                affected_orders.append(order)

    total_units = sum(
        order["quantity"] for order in affected_orders
    )

    return {
        "affected_suppliers": len(disruptions),
        "affected_orders": affected_orders,
        "total_units_at_risk": total_units
    }
@app.get("/inventory")
def get_inventory():
    return fetch_all("SELECT * FROM inventory ORDER BY part")
     
@app.get("/risk")
def analyze_risk():
    inventory = get_inventory()
    impact = analyze_impact()
    affected_parts = {
        order["part"] for order in impact["affected_orders"]
    }

    risks = []

    for item in inventory:
        if item["part"] in affected_parts:
            days_remaining = (
                item["stock_on_hand"] / item["daily_demand"]
            )

            risks.append({
                "part": item["part"],
                "days_remaining": round(days_remaining, 2),
                "risk": "High" if days_remaining < 7 else "Low"
            })

    return risks
@app.get("/recommendations")
def get_recommendations():
    risks = analyze_risk()
    recommendations = []

    for item in risks:
        if item["risk"] == "High":
            action = "Contact supplier and evaluate expedited shipping."
            priority = "Urgent"
        else:
            action = "Monitor supplier delivery status."
            priority = "Normal"

        recommendations.append({
            "part": item["part"],
            "risk": item["risk"],
            "priority": priority,
            "recommended_action": action
        })

    return recommendations

@app.post("/ingest/email")
def ingest_email(email: SupplierEmail):
    try:
        result = extract_disruption(email)
        verification = match_disruption(result)

        review = None

        if result.is_disruption:
            review = create_review(
                email,
                result,
                verification
            )

        return {
            "requires_review": result.is_disruption,
            "extraction": result,
            "verification": verification,
            "review": review
        }

    except ValueError:
        raise HTTPException(
            status_code=502,
            detail="AI extraction failed validation"
        )

    except (ConnectionError, HTTPError, ResponseError):
        raise HTTPException(
            status_code=503,
            detail="Local AI service is unavailable"
        )
@app.get("/reviews")
def list_reviews():
    return get_reviews()


@app.patch("/reviews/{review_id}")
def decide_review(
    review_id: int,
    decision: ReviewDecision
):
    result = record_decision(
        review_id,
        decision.status,
        decision.note
    )

    if result is None:
        raise HTTPException(
            status_code=409,
            detail="No pending review found for this ID"
        )

    return result
@app.get("/dependency-graph")
def get_dependency_graph():
    return build_dependency_graph()
@app.get("/simulate/{order_id}")
def simulate_order(
    order_id: str,
    delay_days: int = Query(..., ge=0, le=365)
):
    try:
        result = simulate_disruption(order_id, delay_days)

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="Purchase order not found"
            )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )
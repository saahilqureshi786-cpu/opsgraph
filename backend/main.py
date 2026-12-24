from fastapi import FastAPI

app = FastAPI(title="OpsGraph API")

@app.get("/")
def home():
    return {"message": "Welcome to OpsGraph"}
@app.get("/suppliers")
def get_suppliers():
    return [
        {"id": 1, "name": "Atlas Components", "status": "Active"},
        {"id": 2, "name": "Pacific Materials", "status": "Delayed"},
        {"id": 3, "name": "Nexus Manufacturing", "status": "Active"}
    ]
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
    return [
        {
            "id": "PO-1001",
            "supplier_id": 1,
            "part": "Hydraulic Pump",
            "quantity": 100
        },
        {
            "id": "PO-1002",
            "supplier_id": 2,
            "part": "Engine Sensor",
            "quantity": 250
        },
        {
            "id": "PO-1003",
            "supplier_id": 2,
            "part": "Control Module",
            "quantity": 150
        }
    ]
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
    return [
        {
            "part": "Hydraulic Pump",
            "stock_on_hand": 200,
            "daily_demand": 20
        },
        {
            "part": "Engine Sensor",
            "stock_on_hand": 100,
            "daily_demand": 25
        },
        {
            "part": "Control Module",
            "stock_on_hand": 300,
            "daily_demand": 20
        }
    ]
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
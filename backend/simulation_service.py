from backend.database import get_connection


def simulate_disruption(order_id: str, delay_days: int):

    if delay_days < 0:
        raise ValueError("Delay cannot be negative")

    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT
                    po.id,
                    po.part,
                    po.quantity,
                    s.name AS supplier_name,
                    i.stock_on_hand,
                    i.daily_demand
                FROM purchase_orders po
                JOIN suppliers s ON po.supplier_id = s.id
                LEFT JOIN inventory i ON po.part = i.part
                WHERE po.id = %s
            """, (order_id.strip().upper(),))

            order = cursor.fetchone()

    if order is None:
        return None

    stock = order["stock_on_hand"]
    demand = order["daily_demand"]

    if stock is None or demand is None:
        raise ValueError("Inventory data is unavailable")

    if stock < 0 or demand < 0:
        raise ValueError("Invalid inventory data")

    coverage = stock / demand if demand > 0 else None

    shortage = max(0, demand * delay_days - stock)

    gap = (
        max(0, delay_days - coverage)
        if coverage is not None
        else 0
    )

    return {
        **order,
        "delay_days": delay_days,
        "inventory_coverage_days": (
            round(coverage, 2)
            if coverage is not None
            else None
        ),
        "potential_shortage_units": shortage,
        "potential_gap_days": round(gap, 2),
        "risk": "High" if shortage > 0 else "Low"
    }
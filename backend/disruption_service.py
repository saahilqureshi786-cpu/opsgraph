from backend.database import fetch_all
from backend.schemas import DisruptionExtraction


def match_disruption(extraction: DisruptionExtraction):

    matched_orders = []
    unmatched_orders = []

    if not extraction.is_disruption:
        return {
            "matched_orders": matched_orders,
            "unmatched_orders": unmatched_orders
        }

    orders = fetch_all("""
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
    """)

    order_lookup = {
        order["id"].upper(): order
        for order in orders
    }

    for order_id in dict.fromkeys(
        oid.strip().upper()
        for oid in extraction.purchase_order_ids
    ):
        order = order_lookup.get(order_id)

        if order is None:
            unmatched_orders.append(order_id)
            continue

        supplier = extraction.supplier_name

        if not supplier:
            status = "Supplier unverified"
        elif supplier.strip().casefold() == order["supplier_name"].strip().casefold():
            status = "Matched"
        else:
            status = "Supplier mismatch"

        matched_orders.append({
            **order,
            "match_status": status
        })

    return {
        "matched_orders": matched_orders,
        "unmatched_orders": unmatched_orders
    }
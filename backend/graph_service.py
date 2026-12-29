from backend.database import fetch_all


def build_dependency_graph():

    suppliers = fetch_all("SELECT * FROM suppliers")
    orders = fetch_all("SELECT * FROM purchase_orders")
    inventory = fetch_all("SELECT * FROM inventory")

    nodes = {}
    edges = []

    for supplier in suppliers:
        node_id = f"supplier:{supplier['id']}"

        nodes[node_id] = {
            "id": node_id,
            "type": "supplier",
            "label": supplier["name"],
            "status": supplier["status"]
        }

    for item in inventory:
        node_id = f"part:{item['part']}"

        nodes[node_id] = {
            "id": node_id,
            "type": "part",
            "label": item["part"],
            "stock_on_hand": item["stock_on_hand"],
            "daily_demand": item["daily_demand"]
        }

    for order in orders:
        order_node = f"order:{order['id']}"
        supplier_node = f"supplier:{order['supplier_id']}"
        part_node = f"part:{order['part']}"

        nodes[order_node] = {
            "id": order_node,
            "type": "purchase_order",
            "label": order["id"],
            "quantity": order["quantity"]
        }

        if part_node not in nodes:
            nodes[part_node] = {
                "id": part_node,
                "type": "part",
                "label": order["part"],
                "stock_on_hand": None,
                "daily_demand": None
            }

        edges.append({
            "source": supplier_node,
            "target": order_node,
            "relation": "supplies"
        })

        edges.append({
            "source": order_node,
            "target": part_node,
            "relation": "contains"
        })

    return {
        "nodes": list(nodes.values()),
        "edges": edges
    }
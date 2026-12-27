from backend.schemas import DisruptionExtraction
from backend.disruption_service import match_disruption
import json

extraction = DisruptionExtraction(
    is_disruption=True,
    supplier_name="Pacific Materials",
    purchase_order_ids=["PO-1002", "PO-9999"],
    affected_parts=["Engine Sensors"],
    delay_days=12,
    summary="Supplier shipment delayed by 12 days.",
    evidence=["Shipment delayed by 12 days."]
)

result = match_disruption(extraction)

assert len(result["matched_orders"]) == 1
assert result["matched_orders"][0]["id"] == "PO-1002"
assert result["matched_orders"][0]["match_status"] == "Matched"
assert result["unmatched_orders"] == ["PO-9999"]

print(json.dumps(result, indent=2))
print("Entity matching test passed!")
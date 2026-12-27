from backend.ai_engine import extract_disruption
from backend.schemas import SupplierEmail

email = SupplierEmail(
    subject="Shipment Delay",
    body=(
        "Pacific Materials has delayed PO-1002 "
        "for Engine Sensors by 12 days."
    )
)

result = extract_disruption(email)

print(result.model_dump_json(indent=2))
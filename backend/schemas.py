from typing import Literal
from pydantic import BaseModel, Field

class SupplierEmail(BaseModel):
    subject: str = ""
    body: str = Field(min_length=1, max_length=10000)

class DisruptionExtraction(BaseModel):
    is_disruption: bool
    supplier_name: str | None
    purchase_order_ids: list[str]
    affected_parts: list[str]
    delay_days: int | None = Field(ge=0)
    summary: str
    evidence: list[str]

class ReviewDecision(BaseModel):
    status: Literal["approved", "rejected"]
    note: str = Field(default="", max_length=2000)

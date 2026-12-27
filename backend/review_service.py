from psycopg.types.json import Jsonb
from backend.database import get_connection
from backend.schemas import SupplierEmail, DisruptionExtraction


def create_review(
    email: SupplierEmail,
    extraction: DisruptionExtraction,
    verification: dict
):
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO disruption_reviews (
                    email_subject,
                    email_body,
                    extraction,
                    verification
                )
                VALUES (%s, %s, %s, %s)
                RETURNING id, status, created_at
            """, (
                email.subject,
                email.body,
                Jsonb(extraction.model_dump(mode="json")),
                Jsonb(verification)
            ))

            return cursor.fetchone()


def get_reviews():
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT *
                FROM disruption_reviews
                ORDER BY created_at DESC, id DESC
            """)

            return cursor.fetchall()


def record_decision(review_id: int, status: str, note: str):
    if status not in ("approved", "rejected"):
        raise ValueError("Invalid review decision")

    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE disruption_reviews
                SET
                    status = %s,
                    review_note = %s,
                    reviewed_at = NOW()
                WHERE id = %s
                    AND status = 'pending'
                RETURNING *
            """, (status, note, review_id))

            return cursor.fetchone()
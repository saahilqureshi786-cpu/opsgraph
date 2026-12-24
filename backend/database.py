import os
import psycopg
from pathlib import Path
from dotenv import load_dotenv
from psycopg.rows import dict_row

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

def get_connection():
    return psycopg.connect(
        host="127.0.0.1",
        port=5432,
        dbname="opsgraph",
        user="opsgraph",
        password=os.environ["POSTGRES_PASSWORD"],
        row_factory=dict_row
    )

def fetch_all(query):
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(query)
            return cursor.fetchall()

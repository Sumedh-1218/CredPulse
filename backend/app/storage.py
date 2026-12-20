from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any, Optional

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "credpulse.db"


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS consents (
                consent_id TEXT PRIMARY KEY,
                msme_id TEXT,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS custom_profiles (
                msme_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                sector TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_consent(consent_id: str, msme_id: Optional[str], payload: dict[str, Any], created_at: str) -> None:
    with _connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO consents (consent_id, msme_id, payload_json, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (consent_id, msme_id, json.dumps(payload), created_at),
        )
        conn.commit()


def get_consent(consent_id: str) -> Optional[dict[str, Any]]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT payload_json FROM consents WHERE consent_id = ?",
            (consent_id,),
        ).fetchone()
    if not row:
        return None
    return json.loads(row["payload_json"])


def save_custom_profile(msme_id: str, name: str, sector: str, payload: dict[str, Any], created_at: str) -> None:
    with _connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO custom_profiles (msme_id, name, sector, payload_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (msme_id, name, sector, json.dumps(payload), created_at),
        )
        conn.commit()


def get_custom_profile(msme_id: str) -> Optional[dict[str, Any]]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT payload_json FROM custom_profiles WHERE msme_id = ?",
            (msme_id,),
        ).fetchone()
    if not row:
        return None
    return json.loads(row["payload_json"])


def list_custom_profiles() -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT payload_json FROM custom_profiles ORDER BY created_at DESC"
        ).fetchall()
    return [json.loads(row["payload_json"]) for row in rows]

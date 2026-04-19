"""Data-access helpers for contacts, campaigns, and sends."""

from __future__ import annotations
import sqlite3
from datetime import datetime
from typing import Optional

from marketing.crm.database import get_connection


# ---------------------------------------------------------------------------
# Contacts
# ---------------------------------------------------------------------------

def upsert_contact(
    email: str,
    first_name: str = "",
    last_name: str = "",
    company: str = "",
    tags: str = "",
    source: str = "",
    conn: Optional[sqlite3.Connection] = None,
) -> int:
    """Insert or update a contact. Returns the contact id."""
    _conn = conn or get_connection()
    try:
        _conn.execute(
            """INSERT INTO contacts (email, first_name, last_name, company, tags, source)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(email) DO UPDATE SET
                 first_name = COALESCE(NULLIF(excluded.first_name, ''), contacts.first_name),
                 last_name  = COALESCE(NULLIF(excluded.last_name, ''), contacts.last_name),
                 company    = COALESCE(NULLIF(excluded.company, ''), contacts.company),
                 tags       = CASE WHEN excluded.tags != '' THEN excluded.tags ELSE contacts.tags END,
                 source     = COALESCE(NULLIF(excluded.source, ''), contacts.source),
                 updated_at = datetime('now')
            """,
            (email.lower().strip(), first_name.strip(), last_name.strip(),
             company.strip(), tags.strip(), source.strip()),
        )
        _conn.commit()
        row = _conn.execute("SELECT id FROM contacts WHERE email = ?", (email.lower().strip(),)).fetchone()
        return row["id"]
    finally:
        if conn is None:
            _conn.close()


def get_active_contacts(tags: str = "", conn: Optional[sqlite3.Connection] = None) -> list[dict]:
    """Return active contacts, optionally filtered by tags (comma-separated, any-match)."""
    _conn = conn or get_connection()
    try:
        if tags:
            tag_list = [t.strip().lower() for t in tags.split(",") if t.strip()]
            placeholders = ",".join("?" for _ in tag_list)
            # Match contacts whose tags column contains at least one of the requested tags
            rows = _conn.execute(
                f"""SELECT * FROM contacts WHERE status = 'active'
                    AND ({" OR ".join("LOWER(tags) LIKE ?" for _ in tag_list)})
                    ORDER BY id""",
                [f"%{t}%" for t in tag_list],
            ).fetchall()
        else:
            rows = _conn.execute(
                "SELECT * FROM contacts WHERE status = 'active' ORDER BY id"
            ).fetchall()
        return [dict(r) for r in rows]
    finally:
        if conn is None:
            _conn.close()


def set_contact_status(contact_id: int, status: str, conn: Optional[sqlite3.Connection] = None):
    _conn = conn or get_connection()
    try:
        _conn.execute("UPDATE contacts SET status = ?, updated_at = datetime('now') WHERE id = ?",
                       (status, contact_id))
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()


def contact_count(status: str = "active", conn: Optional[sqlite3.Connection] = None) -> int:
    _conn = conn or get_connection()
    try:
        row = _conn.execute("SELECT COUNT(*) AS cnt FROM contacts WHERE status = ?", (status,)).fetchone()
        return row["cnt"]
    finally:
        if conn is None:
            _conn.close()


# ---------------------------------------------------------------------------
# Campaigns
# ---------------------------------------------------------------------------

def create_campaign(
    name: str,
    template: str,
    subject: str,
    target_tags: str = "",
    conn: Optional[sqlite3.Connection] = None,
) -> int:
    _conn = conn or get_connection()
    try:
        cur = _conn.execute(
            "INSERT INTO campaigns (name, template, subject, target_tags) VALUES (?, ?, ?, ?)",
            (name, template, subject, target_tags),
        )
        _conn.commit()
        return cur.lastrowid
    finally:
        if conn is None:
            _conn.close()


def update_campaign(campaign_id: int, **fields):
    conn = get_connection()
    try:
        sets = ", ".join(f"{k} = ?" for k in fields)
        conn.execute(f"UPDATE campaigns SET {sets} WHERE id = ?", (*fields.values(), campaign_id))
        conn.commit()
    finally:
        conn.close()


def get_campaign(campaign_id: int, conn: Optional[sqlite3.Connection] = None) -> Optional[dict]:
    _conn = conn or get_connection()
    try:
        row = _conn.execute("SELECT * FROM campaigns WHERE id = ?", (campaign_id,)).fetchone()
        return dict(row) if row else None
    finally:
        if conn is None:
            _conn.close()


# ---------------------------------------------------------------------------
# Sends
# ---------------------------------------------------------------------------

def record_send(campaign_id: int, contact_id: int, status: str = "pending",
                conn: Optional[sqlite3.Connection] = None):
    _conn = conn or get_connection()
    try:
        _conn.execute(
            """INSERT OR IGNORE INTO sends (campaign_id, contact_id, status)
               VALUES (?, ?, ?)""",
            (campaign_id, contact_id, status),
        )
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()


def mark_send(campaign_id: int, contact_id: int, status: str,
              error_message: str = "", conn: Optional[sqlite3.Connection] = None):
    _conn = conn or get_connection()
    try:
        _conn.execute(
            """UPDATE sends SET status = ?, error_message = ?,
               sent_at = CASE WHEN ? = 'sent' THEN datetime('now') ELSE sent_at END
               WHERE campaign_id = ? AND contact_id = ?""",
            (status, error_message, status, campaign_id, contact_id),
        )
        _conn.commit()
    finally:
        if conn is None:
            _conn.close()


def campaign_stats(campaign_id: int, conn: Optional[sqlite3.Connection] = None) -> dict:
    _conn = conn or get_connection()
    try:
        rows = _conn.execute(
            "SELECT status, COUNT(*) AS cnt FROM sends WHERE campaign_id = ? GROUP BY status",
            (campaign_id,),
        ).fetchall()
        stats = {r["status"]: r["cnt"] for r in rows}
        stats["total"] = sum(stats.values())
        return stats
    finally:
        if conn is None:
            _conn.close()

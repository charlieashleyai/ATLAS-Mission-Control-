"""SQLite database setup and connection management."""

import sqlite3
from pathlib import Path
from marketing.config import config

_CREATE_TABLES = """
CREATE TABLE IF NOT EXISTS contacts (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    email           TEXT    NOT NULL UNIQUE,
    first_name      TEXT    NOT NULL DEFAULT '',
    last_name       TEXT    NOT NULL DEFAULT '',
    company         TEXT    NOT NULL DEFAULT '',
    tags            TEXT    NOT NULL DEFAULT '',       -- comma-separated
    status          TEXT    NOT NULL DEFAULT 'active', -- active | unsubscribed | bounced
    source          TEXT    NOT NULL DEFAULT '',
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaigns (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT    NOT NULL,
    template        TEXT    NOT NULL,                  -- template filename
    subject         TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'draft',  -- draft | sending | sent | cancelled
    target_tags     TEXT    NOT NULL DEFAULT '',       -- comma-separated tag filter
    total_recipients INTEGER NOT NULL DEFAULT 0,
    sent_count      INTEGER NOT NULL DEFAULT 0,
    failed_count    INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    sent_at         TEXT
);

CREATE TABLE IF NOT EXISTS sends (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id     INTEGER NOT NULL REFERENCES campaigns(id),
    contact_id      INTEGER NOT NULL REFERENCES contacts(id),
    status          TEXT    NOT NULL DEFAULT 'pending', -- pending | sent | failed | bounced
    error_message   TEXT,
    sent_at         TEXT,
    UNIQUE(campaign_id, contact_id)
);

CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_email  ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_sends_campaign   ON sends(campaign_id);
CREATE INDEX IF NOT EXISTS idx_sends_status     ON sends(status);
"""


def get_connection() -> sqlite3.Connection:
    """Return a connection to the CRM database, creating tables if needed."""
    db_path = config.db_path
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.executescript(_CREATE_TABLES)
    return conn

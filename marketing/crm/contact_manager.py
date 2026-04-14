"""
Contact management: CSV import/export, validation, and list hygiene.
"""

from __future__ import annotations
import csv
import io
import re
from pathlib import Path
from typing import TextIO

from marketing.crm.database import get_connection
from marketing.crm.models import upsert_contact, get_active_contacts, set_contact_status

# RFC-5322 simplified — catches the vast majority of real-world addresses.
_EMAIL_RE = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$"
)

# Throwaway / role-based prefixes that degrade deliverability
_ROLE_PREFIXES = {
    "noreply", "no-reply", "postmaster", "mailer-daemon", "abuse",
    "info", "admin", "webmaster", "hostmaster", "support",
}


def is_valid_email(email: str) -> bool:
    """Basic structural validation."""
    return bool(_EMAIL_RE.match(email.strip().lower()))


def is_role_address(email: str) -> bool:
    """Returns True for role-based addresses that hurt deliverability."""
    local = email.strip().lower().split("@")[0]
    return local in _ROLE_PREFIXES


def clean_email(email: str) -> str:
    """Normalize an email address."""
    return email.strip().lower()


def import_csv(
    source: str | Path | TextIO,
    tag: str = "",
    source_label: str = "csv_import",
    skip_role_addresses: bool = True,
) -> dict:
    """
    Import contacts from a CSV file or file-like object.

    Expected columns (case-insensitive, flexible naming):
      email (required), first_name / first, last_name / last, company, tags

    Returns a summary dict: {imported, skipped, invalid, duplicates, total}.
    """
    if isinstance(source, (str, Path)):
        fh = open(source, newline="", encoding="utf-8-sig")
        should_close = True
    else:
        fh = source
        should_close = False

    stats = {"imported": 0, "skipped": 0, "invalid": 0, "total": 0}

    try:
        reader = csv.DictReader(fh)
        # Normalise header names
        if reader.fieldnames is None:
            return stats
        col_map = _map_columns(reader.fieldnames)
        if "email" not in col_map:
            raise ValueError("CSV must have an 'email' column")

        conn = get_connection()
        try:
            for row in reader:
                stats["total"] += 1
                email_raw = row.get(col_map["email"], "").strip()
                if not email_raw or not is_valid_email(email_raw):
                    stats["invalid"] += 1
                    continue
                if skip_role_addresses and is_role_address(email_raw):
                    stats["skipped"] += 1
                    continue

                row_tags = row.get(col_map.get("tags", ""), "").strip()
                if tag:
                    row_tags = f"{row_tags},{tag}".strip(",") if row_tags else tag

                upsert_contact(
                    email=email_raw,
                    first_name=row.get(col_map.get("first_name", ""), ""),
                    last_name=row.get(col_map.get("last_name", ""), ""),
                    company=row.get(col_map.get("company", ""), ""),
                    tags=row_tags,
                    source=source_label,
                    conn=conn,
                )
                stats["imported"] += 1
        finally:
            conn.close()
    finally:
        if should_close:
            fh.close()

    return stats


def export_csv(path: str | Path, tags: str = "") -> int:
    """Export active contacts to a CSV file. Returns row count."""
    contacts = get_active_contacts(tags=tags)
    with open(path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=[
            "id", "email", "first_name", "last_name", "company", "tags", "source", "created_at",
        ])
        writer.writeheader()
        for c in contacts:
            writer.writerow({k: c[k] for k in writer.fieldnames})
    return len(contacts)


def run_hygiene() -> dict:
    """
    Basic list-hygiene pass on all active contacts:
    - Remove structurally invalid emails (mark as bounced)
    - Flag role-based addresses (mark as unsubscribed)

    Returns: {cleaned, flagged}
    """
    conn = get_connection()
    result = {"cleaned": 0, "flagged": 0}
    try:
        rows = conn.execute("SELECT id, email FROM contacts WHERE status = 'active'").fetchall()
        for row in rows:
            email = row["email"]
            if not is_valid_email(email):
                set_contact_status(row["id"], "bounced", conn=conn)
                result["cleaned"] += 1
            elif is_role_address(email):
                set_contact_status(row["id"], "unsubscribed", conn=conn)
                result["flagged"] += 1
    finally:
        conn.close()
    return result


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

_COLUMN_ALIASES = {
    "email": {"email", "email_address", "e-mail", "e_mail"},
    "first_name": {"first_name", "first", "fname", "given_name"},
    "last_name": {"last_name", "last", "lname", "surname", "family_name"},
    "company": {"company", "organization", "org", "company_name"},
    "tags": {"tags", "tag", "labels", "label", "lists"},
}


def _map_columns(fieldnames: list[str]) -> dict[str, str]:
    """Map logical column names to actual CSV header strings."""
    mapping = {}
    for header in fieldnames:
        normalised = header.strip().lower().replace(" ", "_")
        for logical, aliases in _COLUMN_ALIASES.items():
            if normalised in aliases:
                mapping[logical] = header
                break
    return mapping

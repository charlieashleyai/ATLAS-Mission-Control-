"""
Campaign runner: orchestrates building, validating, and sending email campaigns.
"""

from __future__ import annotations
import logging
import smtplib
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime

from marketing.config import config
from marketing.crm.models import (
    create_campaign,
    update_campaign,
    get_active_contacts,
    record_send,
    mark_send,
    campaign_stats,
)
from marketing.campaigns.email_builder import render_email, render_plain_text
from marketing.campaigns.validators import validate_campaign

log = logging.getLogger("atlas.campaign_runner")


def run_campaign(
    name: str,
    template: str,
    subject: str,
    target_tags: str = "",
    campaign_vars: dict | None = None,
    dry_run: bool | None = None,
) -> dict:
    """
    End-to-end campaign execution.

    Steps:
      1. Validate pre-flight checks
      2. Create campaign record
      3. Resolve recipient list
      4. Build & send emails in batches
      5. Return summary stats

    Set dry_run=True (or env DRY_RUN=true) to log emails without actually sending.
    """
    if dry_run is None:
        dry_run = config.dry_run

    campaign_vars = campaign_vars or {}
    campaign_vars.setdefault("subject", subject)

    # --- 1. Validate ---
    errors = validate_campaign(template, subject, target_tags)
    # In dry-run mode, skip SMTP / sender checks
    if dry_run:
        errors = [e for e in errors if "SMTP" not in e and "Sender email" not in e]
    if errors:
        log.error("Campaign validation failed: %s", errors)
        return {"status": "validation_failed", "errors": errors}

    # --- 2. Create campaign record ---
    campaign_id = create_campaign(name, template, subject, target_tags)
    log.info("Campaign #%d '%s' created", campaign_id, name)

    # --- 3. Resolve recipients ---
    contacts = get_active_contacts(tags=target_tags)
    update_campaign(campaign_id, total_recipients=len(contacts), status="sending")
    log.info("Resolved %d recipients (tags=%s)", len(contacts), target_tags or "*")

    # --- 4. Send ---
    sent = 0
    failed = 0
    smtp_conn = None

    if not dry_run:
        smtp_conn = _connect_smtp()

    try:
        for i, contact in enumerate(contacts):
            record_send(campaign_id, contact["id"], status="pending")

            try:
                html = render_email(template, contact, campaign_vars)
                plain = render_plain_text(template, contact, campaign_vars)
                msg = _build_message(subject, contact["email"], html, plain)

                if dry_run:
                    log.info("[DRY RUN] Would send to %s", contact["email"])
                else:
                    smtp_conn.send_message(msg)
                    log.info("Sent to %s", contact["email"])

                mark_send(campaign_id, contact["id"], "sent")
                sent += 1

            except Exception as exc:
                log.warning("Failed sending to %s: %s", contact["email"], exc)
                mark_send(campaign_id, contact["id"], "failed", str(exc))
                failed += 1

            # Batch throttle
            if (i + 1) % config.batch_size == 0 and i + 1 < len(contacts):
                log.info("Batch pause (%d/%d sent)...", i + 1, len(contacts))
                time.sleep(config.batch_delay_seconds)
    finally:
        if smtp_conn:
            smtp_conn.quit()

    # --- 5. Finalise ---
    update_campaign(
        campaign_id,
        status="sent",
        sent_count=sent,
        failed_count=failed,
        sent_at=datetime.utcnow().isoformat(),
    )

    stats = campaign_stats(campaign_id)
    summary = {
        "status": "sent",
        "campaign_id": campaign_id,
        "dry_run": dry_run,
        "total_recipients": len(contacts),
        "sent": sent,
        "failed": failed,
        "stats": stats,
    }
    log.info("Campaign #%d complete: %s", campaign_id, summary)
    return summary


# ---------------------------------------------------------------------------
# SMTP helpers
# ---------------------------------------------------------------------------

def _connect_smtp() -> smtplib.SMTP:
    """Open and authenticate an SMTP connection."""
    smtp = smtplib.SMTP(config.smtp.host, config.smtp.port, timeout=30)
    smtp.ehlo()
    if config.smtp.use_tls:
        smtp.starttls()
        smtp.ehlo()
    if config.smtp.user and config.smtp.password:
        smtp.login(config.smtp.user, config.smtp.password)
    return smtp


def _build_message(subject: str, to_email: str, html: str, plain: str) -> MIMEMultipart:
    """Construct a multipart email with HTML + plain-text parts."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{config.sender.name} <{config.sender.email}>"
    msg["To"] = to_email
    msg["X-Mailer"] = "ATLAS-Campaign-Engine/0.1"

    msg.attach(MIMEText(plain, "plain", "utf-8"))
    msg.attach(MIMEText(html, "html", "utf-8"))
    return msg

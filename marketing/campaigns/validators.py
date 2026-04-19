"""
Pre-send validation: checks a campaign is safe to mail.
"""

from __future__ import annotations
from pathlib import Path

from marketing.config import config
from marketing.crm.models import get_active_contacts


def validate_campaign(
    template_name: str,
    subject: str,
    target_tags: str = "",
) -> list[str]:
    """
    Run pre-flight checks before sending. Returns a list of error strings.
    Empty list = good to go.
    """
    errors: list[str] = []

    # 1. Template exists
    tpl_path = config.template_dir / template_name
    if not tpl_path.exists():
        errors.append(f"Template not found: {template_name}")

    # 2. Subject line checks
    if not subject or not subject.strip():
        errors.append("Subject line is empty")
    elif len(subject) > 150:
        errors.append(f"Subject line too long ({len(subject)} chars, max 150)")

    # 3. Spam-trigger words (basic list — extend as needed)
    _spam_triggers = [
        "free money", "act now", "click here", "buy now", "limited time",
        "100% free", "no cost", "winner", "congratulations",
    ]
    subject_lower = (subject or "").lower()
    for trigger in _spam_triggers:
        if trigger in subject_lower:
            errors.append(f"Subject contains spam-trigger phrase: '{trigger}'")

    # 4. Recipient list is non-empty
    contacts = get_active_contacts(tags=target_tags)
    if not contacts:
        errors.append("No active contacts match the target tags")

    # 5. SMTP configuration
    if not config.smtp.host:
        errors.append("SMTP host is not configured")
    if not config.sender.email or config.sender.email == "campaigns@example.com":
        errors.append("Sender email is still the default placeholder — update SENDER_EMAIL")

    return errors

"""
Email builder: renders Jinja2 templates with contact + campaign data
and produces ready-to-send HTML strings.
"""

from __future__ import annotations
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

from marketing.config import config


def _get_env() -> Environment:
    return Environment(
        loader=FileSystemLoader(str(config.template_dir)),
        autoescape=select_autoescape(["html"]),
        trim_blocks=True,
        lstrip_blocks=True,
    )


def render_email(
    template_name: str,
    contact: dict,
    campaign_vars: dict | None = None,
) -> str:
    """
    Render a campaign email for a single contact.

    1. Loads the body template (e.g. welcome.html, newsletter.html).
    2. Renders the body with contact + campaign variables.
    3. Injects the rendered body into base.html via {{ body_content }}.

    Returns the final HTML string ready for sending.
    """
    env = _get_env()
    campaign_vars = campaign_vars or {}

    # Merge standard context
    ctx = _build_context(contact, campaign_vars)

    # Render the body template first
    body_template = env.get_template(template_name)
    body_html = body_template.render(**ctx)

    # Render into the base layout
    base_template = env.get_template("base.html")
    final_html = base_template.render(body_content=body_html, **ctx)

    return final_html


def render_plain_text(
    template_name: str,
    contact: dict,
    campaign_vars: dict | None = None,
) -> str:
    """
    Generate a minimal plain-text fallback from the template variables.
    Suitable for the text/plain MIME part.
    """
    campaign_vars = campaign_vars or {}
    ctx = _build_context(contact, campaign_vars)

    lines = [
        ctx.get("subject", ""),
        "",
        f"Hi {ctx.get('first_name', 'there')},",
        "",
    ]

    # Pull the intro / promo intro if available
    for key in ("intro_text", "promo_intro"):
        if ctx.get(key):
            lines.append(ctx[key])
            lines.append("")

    if ctx.get("cta_url"):
        lines.append(f"Learn more: {ctx['cta_url']}")
        lines.append("")

    if ctx.get("offer_url"):
        lines.append(f"Claim your offer: {ctx['offer_url']}")
        lines.append("")

    lines += [
        f"-- {ctx.get('company_name', '')}",
        ctx.get("company_address", ""),
        "",
        f"Unsubscribe: {ctx.get('unsubscribe_url', '')}",
    ]
    return "\n".join(lines)


def preview_email(template_name: str, campaign_vars: dict | None = None) -> str:
    """Render a preview using a dummy contact — useful for QA before sending."""
    dummy_contact = {
        "id": 0,
        "email": "preview@example.com",
        "first_name": "Preview",
        "last_name": "User",
        "company": "Example Corp",
        "tags": "",
    }
    return render_email(template_name, dummy_contact, campaign_vars)


# ---------------------------------------------------------------------------
# Internal
# ---------------------------------------------------------------------------

def _build_context(contact: dict, campaign_vars: dict) -> dict:
    """Merge contact fields, company defaults, and campaign-specific vars."""
    ctx = {
        # Company defaults
        "company_name": config.company.name,
        "company_address": config.company.address,
        "unsubscribe_url": config.company.unsubscribe_url.replace(
            "{{ contact_id }}", str(contact.get("id", ""))
        ),
        "preferences_url": config.company.preferences_url.replace(
            "{{ contact_id }}", str(contact.get("id", ""))
        ),
        # Contact fields
        "contact_id": contact.get("id", ""),
        "email": contact.get("email", ""),
        "first_name": contact.get("first_name", "there"),
        "last_name": contact.get("last_name", ""),
        "contact_company": contact.get("company", ""),
        # Header defaults
        "header_subtitle": "",
        "subject": "",
    }
    ctx.update(campaign_vars)
    return ctx

#!/usr/bin/env python3
"""
ATLAS Marketing Campaign Engine — CLI Entry Point

Usage:
  # Import contacts from CSV
  python -m marketing.run_campaign import contacts.csv --tag=launch-list

  # Run list hygiene
  python -m marketing.run_campaign hygiene

  # Preview a template in the browser
  python -m marketing.run_campaign preview welcome.html

  # Dry-run a campaign (no emails sent)
  python -m marketing.run_campaign send \\
      --name "Welcome Series #1" \\
      --template welcome.html \\
      --subject "Welcome to ATLAS, {{first_name}}!" \\
      --tags launch-list \\
      --dry-run

  # Send for real
  python -m marketing.run_campaign send \\
      --name "Welcome Series #1" \\
      --template welcome.html \\
      --subject "Welcome to ATLAS!" \\
      --tags launch-list

  # Show campaign stats
  python -m marketing.run_campaign stats <campaign_id>

  # Export contacts
  python -m marketing.run_campaign export contacts_out.csv --tags launch-list
"""

import argparse
import json
import logging
import sys
import webbrowser
import tempfile
from pathlib import Path

# Ensure the project root is on sys.path so `marketing` is importable.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from marketing.crm.contact_manager import import_csv, export_csv, run_hygiene
from marketing.crm.models import contact_count, campaign_stats, get_campaign
from marketing.campaigns.email_builder import preview_email
from marketing.campaigns.campaign_runner import run_campaign

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("atlas.cli")


def cmd_import(args):
    log.info("Importing contacts from %s ...", args.file)
    stats = import_csv(args.file, tag=args.tag, source_label=args.source)
    print(json.dumps(stats, indent=2))
    print(f"\nActive contacts in CRM: {contact_count()}")


def cmd_hygiene(args):
    log.info("Running list hygiene...")
    result = run_hygiene()
    print(json.dumps(result, indent=2))
    print(f"Active contacts remaining: {contact_count()}")


def cmd_preview(args):
    campaign_vars = _parse_vars(args.var)
    html = preview_email(args.template, campaign_vars)
    tmp = Path(tempfile.mktemp(suffix=".html"))
    tmp.write_text(html, encoding="utf-8")
    print(f"Preview written to {tmp}")
    if not args.no_open:
        webbrowser.open(f"file://{tmp}")


def cmd_send(args):
    campaign_vars = _parse_vars(args.var)
    result = run_campaign(
        name=args.name,
        template=args.template,
        subject=args.subject,
        target_tags=args.tags,
        campaign_vars=campaign_vars,
        dry_run=args.dry_run,
    )
    print(json.dumps(result, indent=2, default=str))


def cmd_stats(args):
    campaign = get_campaign(args.campaign_id)
    if not campaign:
        print(f"Campaign #{args.campaign_id} not found.")
        sys.exit(1)
    stats = campaign_stats(args.campaign_id)
    print(f"Campaign: {campaign['name']}")
    print(f"Status:   {campaign['status']}")
    print(f"Template: {campaign['template']}")
    print(f"Subject:  {campaign['subject']}")
    print(json.dumps(stats, indent=2))


def cmd_export(args):
    count = export_csv(args.file, tags=args.tags)
    print(f"Exported {count} contacts to {args.file}")


def _parse_vars(var_list: list[str] | None) -> dict:
    """Parse --var key=value pairs into a dict."""
    if not var_list:
        return {}
    result = {}
    for item in var_list:
        if "=" not in item:
            log.warning("Skipping malformed --var: %s (expected key=value)", item)
            continue
        k, v = item.split("=", 1)
        result[k.strip()] = v.strip()
    return result


def main():
    parser = argparse.ArgumentParser(
        prog="atlas-campaign",
        description="ATLAS Marketing Campaign Engine — Phase 1",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    # import
    p_import = sub.add_parser("import", help="Import contacts from CSV")
    p_import.add_argument("file", help="Path to CSV file")
    p_import.add_argument("--tag", default="", help="Tag to apply to all imported contacts")
    p_import.add_argument("--source", default="csv_import", help="Source label")

    # hygiene
    sub.add_parser("hygiene", help="Run list-hygiene pass")

    # preview
    p_preview = sub.add_parser("preview", help="Preview a template in the browser")
    p_preview.add_argument("template", help="Template filename (e.g. welcome.html)")
    p_preview.add_argument("--var", action="append", help="Template var as key=value")
    p_preview.add_argument("--no-open", action="store_true", help="Don't open browser")

    # send
    p_send = sub.add_parser("send", help="Send a campaign")
    p_send.add_argument("--name", required=True, help="Campaign name")
    p_send.add_argument("--template", required=True, help="Template filename")
    p_send.add_argument("--subject", required=True, help="Email subject line")
    p_send.add_argument("--tags", default="", help="Target contact tags (comma-separated)")
    p_send.add_argument("--var", action="append", help="Template var as key=value")
    p_send.add_argument("--dry-run", action="store_true", help="Log sends without mailing")

    # stats
    p_stats = sub.add_parser("stats", help="Show campaign send stats")
    p_stats.add_argument("campaign_id", type=int, help="Campaign ID")

    # export
    p_export = sub.add_parser("export", help="Export contacts to CSV")
    p_export.add_argument("file", help="Output CSV path")
    p_export.add_argument("--tags", default="", help="Filter by tags")

    args = parser.parse_args()
    cmd_map = {
        "import": cmd_import,
        "hygiene": cmd_hygiene,
        "preview": cmd_preview,
        "send": cmd_send,
        "stats": cmd_stats,
        "export": cmd_export,
    }
    cmd_map[args.command](args)


if __name__ == "__main__":
    main()

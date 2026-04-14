"""
Campaign & SMTP configuration.

Environment variables (or .env via python-dotenv):
  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_USE_TLS
  SENDER_EMAIL, SENDER_NAME
  COMPANY_NAME, COMPANY_ADDRESS
  UNSUBSCRIBE_URL, PREFERENCES_URL
  DATABASE_PATH  (default: marketing/data/atlas_crm.db)
"""

import os
from dataclasses import dataclass, field
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # python-dotenv is optional

_ROOT = Path(__file__).resolve().parent


@dataclass
class SMTPConfig:
    host: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    port: int = int(os.getenv("SMTP_PORT", "587"))
    user: str = os.getenv("SMTP_USER", "")
    password: str = os.getenv("SMTP_PASSWORD", "")
    use_tls: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"


@dataclass
class SenderConfig:
    email: str = os.getenv("SENDER_EMAIL", "campaigns@example.com")
    name: str = os.getenv("SENDER_NAME", "ATLAS Marketing")


@dataclass
class CompanyConfig:
    name: str = os.getenv("COMPANY_NAME", "ATLAS Mission Control")
    address: str = os.getenv("COMPANY_ADDRESS", "123 Innovation Drive, San Francisco, CA 94105")
    unsubscribe_url: str = os.getenv("UNSUBSCRIBE_URL", "https://example.com/unsubscribe?id={{ contact_id }}")
    preferences_url: str = os.getenv("PREFERENCES_URL", "https://example.com/preferences?id={{ contact_id }}")


@dataclass
class AppConfig:
    smtp: SMTPConfig = field(default_factory=SMTPConfig)
    sender: SenderConfig = field(default_factory=SenderConfig)
    company: CompanyConfig = field(default_factory=CompanyConfig)
    db_path: Path = Path(os.getenv("DATABASE_PATH", str(_ROOT / "data" / "atlas_crm.db")))
    template_dir: Path = _ROOT / "templates"
    batch_size: int = int(os.getenv("BATCH_SIZE", "50"))
    batch_delay_seconds: float = float(os.getenv("BATCH_DELAY", "2.0"))
    dry_run: bool = os.getenv("DRY_RUN", "false").lower() == "true"


config = AppConfig()

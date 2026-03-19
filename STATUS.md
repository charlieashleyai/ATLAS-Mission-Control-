# ATLAS Mission Control - Project Status

**Last Updated:** 2026-03-19

---

## Current Sprint

### WooCommerce Tracking Email Fix (castnets.com)
| Field | Value |
|-------|-------|
| **Priority** | HIGH |
| **Status** | BLOCKED - Awaiting Credentials |
| **Client** | fitech / castnets.com |
| **Assigned** | Claude (claude/fix-woo-tracking-emails-PgUWU) |

**Problem:** Customers receive "order shipped" emails with no tracking number attached. Tracking numbers from Shippo are not populating in the HubSpot custom field or in the WooCommerce transactional emails sent to retail clients.

**Investigation Plan:**
1. [ ] Obtain WooCommerce REST API credentials for castnets.com
2. [ ] Obtain HubSpot private app access token
3. [ ] Obtain Shippo API token
4. [ ] Obtain SFTP access to castnets.com server
5. [ ] Review WooCommerce order data — verify tracking numbers exist on orders
6. [ ] Review Shippo integration — confirm tracking numbers are generated and synced back
7. [ ] Review email templates — check if tracking number merge tags are correctly placed
8. [ ] Review HubSpot custom field — verify field name, data type, and sync logic
9. [ ] Create test order via sales@hubautomation.io to reproduce the issue
10. [ ] Fix email template subject line, content, and formatting
11. [ ] Fix tracking number sync to HubSpot
12. [ ] Verify fix end-to-end with test order

**Blockers:**
- No WooCommerce, HubSpot, Shippo, or SFTP credentials available in the current environment
- No integration code found in this repository — code likely lives on the castnets.com server or in a separate repo

---

## Infrastructure Status

| Component | Port | Status |
|-----------|------|--------|
| Dashboard UI | 3001 | Not deployed (scripts ready) |
| Open WebUI | 3000 | Not deployed |
| Marketing Agents API | 8765 | Not deployed |
| Projects & Tasks API | 8766 | Not deployed |
| Doctor Agent API | 8767 | Not deployed |
| Builder Agent API | 8768 | Not deployed |

---

## Completed Work
- Initial repository setup with deployment scripts
- MOON testing framework created
- UI build and deployment pipeline ready
- Documentation complete (deployment guide, build scripts, quick reference)

---

## Notes
- This repo is deployment orchestration only — application source code resides on the Mac mini (192.168.1.100) at `/Users/macbookpro/mission-control-claude/`
- All services designed for local network access (no public endpoints)

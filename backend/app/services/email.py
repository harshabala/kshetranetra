"""Transactional email delivery (config-gated).

When SMTP is not configured the service logs and returns without raising.
Production deliverability (SPF, DKIM, DMARC) is an ops concern — configure DNS
for the domain in SMTP_FROM before going live.
"""
from __future__ import annotations

import logging
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

logger = logging.getLogger(__name__)


def _smtp_configured() -> bool:
    return bool(
        os.getenv("SMTP_HOST")
        and os.getenv("SMTP_PORT")
        and os.getenv("SMTP_USER")
        and os.getenv("SMTP_PASSWORD")
        and os.getenv("SMTP_FROM")
    )


def _frontend_base_url() -> str:
    return os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")


def send_email(
    to: str,
    subject: str,
    html_body: str,
    text_body: Optional[str] = None,
) -> bool:
    """Send an email. Returns True if sent, False if skipped (unconfigured) or failed."""
    if not _smtp_configured():
        logger.info(
            "email: SMTP not configured — skipping send to=%s subject=%r",
            to,
            subject,
        )
        return False

    from_addr = os.getenv("SMTP_FROM", "")
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = from_addr
    msg["To"] = to

    if text_body:
        msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    host = os.getenv("SMTP_HOST", "")
    port = int(os.getenv("SMTP_PORT", "587"))
    user = os.getenv("SMTP_USER", "")
    password = os.getenv("SMTP_PASSWORD", "")

    try:
        with smtplib.SMTP(host, port, timeout=30) as server:
            server.starttls()
            server.login(user, password)
            server.sendmail(from_addr, [to], msg.as_string())
        logger.info("email: sent to=%s subject=%r", to, subject)
        return True
    except Exception:
        logger.exception("email: failed to send to=%s subject=%r", to, subject)
        return False


def send_verification_email(to: str, token: str) -> bool:
    verify_url = f"{_frontend_base_url()}/auth/verify?token={token}"
    subject = "Verify your KshetraNetra email"
    text_body = (
        "Welcome to KshetraNetra.\n\n"
        f"Verify your email by visiting: {verify_url}\n\n"
        "This link expires in 24 hours. If you did not create an account, ignore this message."
    )
    html_body = f"""<!DOCTYPE html>
<html><body style="font-family:sans-serif;line-height:1.5;color:#1a1a1a;">
<p>Welcome to <strong>KshetraNetra</strong>.</p>
<p><a href="{verify_url}">Verify your email address</a></p>
<p style="color:#666;font-size:14px;">This link expires in 24 hours. If you did not create an account, you can ignore this email.</p>
</body></html>"""
    return send_email(to, subject, html_body, text_body)


def send_password_reset_email(to: str, token: str) -> bool:
    reset_url = f"{_frontend_base_url()}/auth/reset-password?token={token}"
    subject = "Reset your KshetraNetra password"
    text_body = (
        "You requested a password reset for KshetraNetra.\n\n"
        f"Reset your password: {reset_url}\n\n"
        "This link expires in 1 hour. If you did not request this, ignore this message."
    )
    html_body = f"""<!DOCTYPE html>
<html><body style="font-family:sans-serif;line-height:1.5;color:#1a1a1a;">
<p>You requested a password reset for <strong>KshetraNetra</strong>.</p>
<p><a href="{reset_url}">Reset your password</a></p>
<p style="color:#666;font-size:14px;">This link expires in 1 hour. If you did not request this, you can ignore this email.</p>
</body></html>"""
    return send_email(to, subject, html_body, text_body)


def send_change_email_verification(to: str, token: str) -> bool:
    verify_url = f"{_frontend_base_url()}/auth/verify?token={token}"
    subject = "Confirm your new KshetraNetra email"
    text_body = (
        "You requested to change the email on your KshetraNetra account.\n\n"
        f"Confirm your new address: {verify_url}\n\n"
        "This link expires in 24 hours. If you did not request this, ignore this message."
    )
    html_body = f"""<!DOCTYPE html>
<html><body style="font-family:sans-serif;line-height:1.5;color:#1a1a1a;">
<p>Confirm your new email for <strong>KshetraNetra</strong>.</p>
<p><a href="{verify_url}">Confirm new email address</a></p>
<p style="color:#666;font-size:14px;">This link expires in 24 hours. If you did not request this, you can ignore this email.</p>
</body></html>"""
    return send_email(to, subject, html_body, text_body)
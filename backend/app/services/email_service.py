"""
Email service using Mailtrap.io API.
Configure MAILTRAP_API_TOKEN in your environment.
"""
import os
import logging
import mailtrap as mt

logger = logging.getLogger("mapmaker-email")

MAILTRAP_TOKEN = os.getenv("MAILTRAP_API_TOKEN", "")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
FROM_EMAIL = os.getenv("MAILTRAP_FROM_EMAIL", "noreply@meridianmaps.io")
FROM_NAME = os.getenv("MAILTRAP_FROM_NAME", "Meridian Maps")


def send_verification_email(to_email: str, verification_token: str) -> bool:
    """
    Send an email verification link via Mailtrap API.
    Returns True on success, False on error.
    """
    if not MAILTRAP_TOKEN:
        logger.warning("MAILTRAP_API_TOKEN not set. Skipping email send.")
        logger.info(f"[DEV] Verification URL: {FRONTEND_URL}/auth/verify?token={verification_token}")
        return True  # Return True in dev so flow doesn't break

    verify_url = f"{FRONTEND_URL}/auth/verify?token={verification_token}"

    mail = mt.Mail(
        sender=mt.Address(email=FROM_EMAIL, name=FROM_NAME),
        to=[mt.Address(email=to_email)],
        subject="Verify your Meridian Maps account",
        html=f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your Meridian Maps account</title>
</head>
<body style="margin:0;padding:0;background:#09090b;font-family:'Helvetica Neue',sans-serif;">
  <table cellpadding="0" cellspacing="0" width="100%" style="background:#09090b;padding:48px 20px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#111113;border-radius:16px;overflow:hidden;border:1px solid #27272a;">
          <!-- Header -->
          <tr>
            <td style="padding:36px 40px 24px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:28px;">
                <span style="background:#6366f1;width:32px;height:32px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;">
                  <span style="color:white;font-size:16px;font-weight:700;">M</span>
                </span>
                <span style="color:#e4e4e7;font-size:16px;font-weight:600;letter-spacing:-0.3px;">Meridian</span>
              </div>
              <h1 style="color:#fafafa;font-size:22px;font-weight:600;margin:0 0 8px;letter-spacing:-0.5px;">
                Confirm your email address
              </h1>
              <p style="color:#71717a;font-size:15px;line-height:1.6;margin:0;">
                Welcome to Meridian Maps! Click the button below to verify your email address and start designing.
              </p>
            </td>
          </tr>
          <!-- Button -->
          <tr>
            <td style="padding:4px 40px 32px;">
              <a href="{verify_url}" style="display:inline-block;background:#6366f1;color:white;padding:13px 28px;border-radius:10px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.2px;">
                Verify my account
              </a>
            </td>
          </tr>
          <!-- URL fallback -->
          <tr>
            <td style="padding:0 40px 24px;">
              <p style="color:#52525b;font-size:12px;line-height:1.6;margin:0;">
                Or paste this link in your browser:<br/>
                <a href="{verify_url}" style="color:#818cf8;word-break:break-all;">{verify_url}</a>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="border-top:1px solid #27272a;padding:20px 40px;">
              <p style="color:#3f3f46;font-size:11px;margin:0;">
                If you did not create a Meridian account, please ignore this email.
                This link expires in 24 hours.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
        """,
        text=f"Verify your Meridian Maps account by clicking this link:\n{verify_url}\n\nIf you didn't sign up, please ignore this message.",
    )

    try:
        client = mt.MailtrapClient(token=MAILTRAP_TOKEN)
        client.send(mail)
        logger.info(f"Verification email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send verification email to {to_email}: {e}")
        return False

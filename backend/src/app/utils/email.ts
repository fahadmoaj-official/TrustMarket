import nodemailer from "nodemailer";
import config from "../config";

export type EmailProvider = "resend" | "brevo" | "smtp" | "none";

export interface SendOtpResult {
    delivered: boolean;
    previewMode: boolean;
    provider: EmailProvider;
    error?: string;
}

function parseFrom(raw: string): { name: string; email: string } {
    const cleaned = raw.replace(/^["']|["']$/g, "").trim();
    const match = cleaned.match(/^(.*?)\s*<([^>]+)>$/);
    if (match) {
        return {
            name: match[1].replace(/^["']|["']$/g, "").trim() || "TrustMarket",
            email: match[2].trim(),
        };
    }
    return { name: "TrustMarket", email: cleaned };
}

export function getEmailProviderStatus(): { provider: EmailProvider; configured: boolean } {
    if (config.resend_api_key) {
        return { provider: "resend", configured: true };
    }
    if (config.brevo_api_key) {
        return { provider: "brevo", configured: true };
    }
    const cleanPass = config.smtp_pass.replace(/\s+/g, "");
    if (config.smtp_host && config.smtp_user && cleanPass) {
        return { provider: "smtp", configured: true };
    }
    return { provider: "none", configured: false };
}

function buildOtpEmailHtml(name: string, otp: string): string {
    const digits = otp
        .split("")
        .map(
            (d) => `
      <span style="display:inline-block;width:44px;height:52px;line-height:52px;margin:0 4px;background:#ECFDF5;border:2px solid #059669;border-radius:10px;font-family:'Courier New',monospace;font-size:24px;font-weight:800;color:#064E3B;text-align:center;">
        ${d}
      </span>`,
        )
        .join("");

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Verify your TrustMarket email</title>
</head>
<body style="margin:0;padding:0;background:#F3F8F5;font-family:Inter,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#FFFFFF;border:1px solid #D1FAE5;border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(6,78,59,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#022C22,#059669);padding:28px 32px;text-align:center;color:#FFFFFF;">
              <div style="display:inline-block;padding:6px 14px;border-radius:99px;background:rgba(255,255,255,0.16);font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;margin-bottom:10px;">
                Trust Before Transaction
              </div>
              <h1 style="margin:0;font-size:26px;font-weight:800;letter-spacing:-0.4px;">
                Trust<span style="color:#6EE7B7;">Market</span>
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 24px;text-align:center;">
              <h2 style="margin:0 0 10px;font-size:20px;color:#064E3B;">Verify Your Email Address</h2>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
                Hello <strong>${name}</strong>, welcome to TrustMarket! Enter the 6-digit verification code below to activate your account and access your profile.
              </p>
              <div style="margin:24px 0;">
                ${digits}
              </div>
              <div style="display:inline-block;margin-top:8px;padding:8px 16px;border-radius:99px;background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;font-size:12px;font-weight:600;">
                This code expires in 10 minutes
              </div>
              <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748B;">
                Do not share this OTP with anyone. TrustMarket staff will never ask for your verification code.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:18px 32px;text-align:center;font-size:11px;color:#64748B;">
              © ${new Date().getFullYear()} TrustMarket · Trusted Transaction Layer<br/>
              If you did not request this account, you can safely ignore this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOtpEmail(params: {
    to: string;
    name: string;
    otp: string;
}): Promise<SendOtpResult> {
    const html = buildOtpEmailHtml(params.name, params.otp);
    const subject = `${params.otp} is your TrustMarket verification code`;
    const text = `Hello ${params.name}, your TrustMarket 6-digit verification code is ${params.otp}. It expires in 10 minutes.`;

    // 1. Resend HTTPS API (Port 443 — works on Render Free Tier!)
    if (config.resend_api_key) {
        try {
            const resp = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${config.resend_api_key}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: config.email_from || "TrustMarket <onboarding@resend.dev>",
                    to: [params.to],
                    subject,
                    html,
                    text,
                }),
                signal: AbortSignal.timeout(10000),
            });
            if (!resp.ok) {
                const body = await resp.text();
                console.error(`[TrustMarket Mailer] Resend HTTP error (${resp.status}):`, body);
                return {
                    delivered: false,
                    previewMode: false,
                    provider: "resend",
                    error: `Resend API error (${resp.status}): ${body.slice(0, 140)}`,
                };
            }
            console.log(`[TrustMarket Mailer] ✅ Real OTP email delivered via Resend to ${params.to}`);
            return { delivered: true, previewMode: false, provider: "resend" };
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Resend request failed";
            console.error("[TrustMarket Mailer] Resend exception:", msg);
            return { delivered: false, previewMode: false, provider: "resend", error: msg };
        }
    }

    // 2. Brevo HTTPS API (Port 443 — works on Render Free Tier & verified Gmail sender!)
    if (config.brevo_api_key) {
        try {
            const sender = parseFrom(config.email_from || config.smtp_from);
            const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
                method: "POST",
                headers: {
                    "api-key": config.brevo_api_key,
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    sender: { name: sender.name, email: sender.email },
                    to: [{ email: params.to, name: params.name }],
                    subject,
                    htmlContent: html,
                    textContent: text,
                }),
                signal: AbortSignal.timeout(10000),
            });
            if (!resp.ok) {
                const body = await resp.text();
                console.error(`[TrustMarket Mailer] Brevo HTTP error (${resp.status}):`, body);
                return {
                    delivered: false,
                    previewMode: false,
                    provider: "brevo",
                    error: `Brevo API error (${resp.status}): ${body.slice(0, 140)}`,
                };
            }
            console.log(`[TrustMarket Mailer] ✅ Real OTP email delivered via Brevo to ${params.to}`);
            return { delivered: true, previewMode: false, provider: "brevo" };
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Brevo request failed";
            console.error("[TrustMarket Mailer] Brevo exception:", msg);
            return { delivered: false, previewMode: false, provider: "brevo", error: msg };
        }
    }

    // 3. Nodemailer SMTP (Works locally & on paid servers; Render Free Tier blocks ports 25/465/587)
    const cleanPass = config.smtp_pass.replace(/\s+/g, "");
    if (config.smtp_host && config.smtp_user && cleanPass) {
        try {
            const transporter = nodemailer.createTransport({
                host: config.smtp_host,
                port: config.smtp_port,
                secure: config.smtp_secure,
                auth: {
                    user: config.smtp_user.trim(),
                    pass: cleanPass,
                },
                connectionTimeout: 8000,
                greetingTimeout: 8000,
                socketTimeout: 10000,
            });

            await transporter.sendMail({
                from: config.smtp_from.replace(/^["']|["']$/g, ""),
                to: params.to,
                subject,
                text,
                html,
            });

            console.log(`[TrustMarket Mailer] ✅ Real OTP email delivered via SMTP to ${params.to}`);
            return { delivered: true, previewMode: false, provider: "smtp" };
        } catch (err) {
            const code = (err as { code?: string })?.code || "";
            const rawMsg = err instanceof Error ? err.message : "SMTP delivery failed";
            const isBlocked =
                code === "ETIMEDOUT" ||
                code === "ECONNREFUSED" ||
                code === "ENETUNREACH" ||
                /timeout/i.test(rawMsg);
            const friendlyError = isBlocked
                ? `SMTP port ${config.smtp_port} timed out/blocked on host (Render Free Tier blocks SMTP). Configure RESEND_API_KEY or BREVO_API_KEY for HTTPS delivery.`
                : rawMsg;
            console.error(`[TrustMarket Mailer] ❌ SMTP failed (${code}):`, friendlyError);
            return {
                delivered: false,
                previewMode: false,
                provider: "smtp",
                error: friendlyError,
            };
        }
    }

    // Development fallback when no email credentials are configured
    console.log(
        `[TrustMarket Mailer - DEV PREVIEW] To: ${params.to} | 6-Digit OTP: ${params.otp} (Configure RESEND_API_KEY, BREVO_API_KEY, or SMTP_* env vars)`,
    );
    return {
        delivered: false,
        previewMode: true,
        provider: "none",
        error: "Email provider not configured on server (missing RESEND_API_KEY / BREVO_API_KEY / SMTP_PASS).",
    };
}

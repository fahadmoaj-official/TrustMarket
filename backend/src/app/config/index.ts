import dotenv from "dotenv";
import path from "path";


dotenv.config({ path: path.join(process.cwd(), ".env") });


export default {
    node_env: process.env.NODE_ENV,
    port: process.env.PORT || 5050,
    database_url: process.env.DATABASE_URL || process.env.DATABASE_URI,
    bak_url: process.env.APP_URL,
    frontend_url: process.env.FRONTEND_URL || "http://localhost:5174",
    bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS || "10",
    jwt_access_secret: process.env.JWT_ACCESS_SECRET || "trustmarket-dev-access-secret",
    jwt_refresh_secret: process.env.JWT_REFRESH_SECRET || "trustmarket-dev-refresh-secret",
    jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN || "1d",
    jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    smtp_host: process.env.SMTP_HOST || "",
    smtp_port: Number(process.env.SMTP_PORT || 587),
    smtp_secure: process.env.SMTP_SECURE === "true",
    smtp_user: process.env.SMTP_USER || "",
    smtp_pass: process.env.SMTP_PASS || "",
    smtp_from: process.env.SMTP_FROM || '"TrustMarket" <no-reply@trustmarket.bd>',
    resend_api_key: (process.env.RESEND_API_KEY || "").trim(),
    brevo_api_key: (process.env.BREVO_API_KEY || "").trim(),
    email_from: (process.env.EMAIL_FROM || process.env.SMTP_FROM || "TrustMarket <onboarding@resend.dev>").trim(),
}
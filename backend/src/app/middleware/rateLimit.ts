import { rateLimit } from "express-rate-limit";

// General API rate limit: 300 requests per 15 minutes per IP
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many requests. Please slow down and try again shortly.",
    },
});

// Strict Auth rate limit: 40 requests per 15 minutes per IP
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many login or registration attempts. Please try again in 15 minutes.",
    },
});

// OTP rate limit: 12 attempts per 10 minutes per IP
export const otpLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 12,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many OTP attempts. Please wait 10 minutes before trying again.",
    },
});

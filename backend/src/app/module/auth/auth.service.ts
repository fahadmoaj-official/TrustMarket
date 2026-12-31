import bcrypt from "bcryptjs";
import httpStatus from "http-status";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import { AccountState, Role, VerificationStatus } from "../../../generated/prisma/enums";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { sendOtpEmail } from "../../utils/email";
import { jwtUtils } from "../../utils/jwt";
import { ILoginPayload, IRegisterPayload, IRequestUser } from "./auth.interface";

function generateOtp6(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
}

function signTokens(user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    username: string;
}) {
    const jwtPayload = {
        userId: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
    };
    const accessToken = jwtUtils.createToken(
        jwtPayload,
        config.jwt_access_secret,
        (config.jwt_access_expires_in || "1d") as unknown as SignOptions,
    );
    const refreshToken = jwtUtils.createToken(
        jwtPayload,
        config.jwt_refresh_secret,
        (config.jwt_refresh_expires_in || "7d") as unknown as SignOptions,
    );
    return { accessToken, refreshToken };
}

const register = async (payload: IRegisterPayload) => {
    const name = String(payload.name || "").trim();
    const email = String(payload.email || "").trim().toLowerCase();
    const phone = String(payload.phone || "").trim();
    const password = String(payload.password || "");
    const city = String(payload.city || "").trim() || "Dhaka";

    if (name.length < 2) {
        throw new AppError(httpStatus.BAD_REQUEST, "Full name must be at least 2 characters.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError(httpStatus.BAD_REQUEST, "Please enter a valid email address.");
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        throw new AppError(
            httpStatus.BAD_REQUEST,
            "Please enter a valid phone number (10–15 digits).",
        );
    }
    if (password.length < 6) {
        throw new AppError(httpStatus.BAD_REQUEST, "Password must be at least 6 characters.");
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        if (!existing.emailVerified) {
            const otp = generateOtp6();
            const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
            const updatedUser = await prisma.user.update({
                where: { id: existing.id },
                data: {
                    name,
                    phone,
                    city,
                    password: await bcrypt.hash(password, Number(config.bcrypt_salt_rounds) || 10),
                    emailOtp: otp,
                    emailOtpExpiresAt: otpExpiresAt,
                },
                omit: { password: true, emailOtp: true },
            });
            const mailResult = await sendOtpEmail({ to: email, name: updatedUser.name, otp });
            if (mailResult.delivered) {
                return {
                    user: updatedUser,
                    requiresEmailVerification: true,
                    emailSent: true,
                    emailProvider: mailResult.provider,
                    emailError: undefined,
                    accessToken: undefined,
                    refreshToken: undefined,
                };
            }
            const verifiedUser = await prisma.user.update({
                where: { id: existing.id },
                data: {
                    emailVerified: true,
                    emailOtp: null,
                    emailOtpExpiresAt: null,
                    onlineNow: true,
                    lastActiveAt: new Date(),
                },
                omit: { password: true, emailOtp: true },
            });
            const tokens = signTokens(verifiedUser);
            return {
                user: verifiedUser,
                requiresEmailVerification: false,
                emailSent: false,
                emailProvider: mailResult.provider,
                emailError: mailResult.error,
                ...tokens,
            };
        }
        throw new AppError(httpStatus.CONFLICT, "An account with this email already exists.");
    }

    const baseUsername =
        (payload.username || payload.name)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 14) || `user${Math.floor(100 + Math.random() * 899)}`;

    const taken = await prisma.user.findUnique({ where: { username: baseUsername } });
    const username = taken
        ? `${baseUsername}${Math.floor(10 + Math.random() * 89)}`
        : baseUsername;

    const rounds = Number(config.bcrypt_salt_rounds) || 10;
    const hashedPassword = await bcrypt.hash(payload.password, rounds);
    const otp = generateOtp6();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const user = await prisma.user.create({
        data: {
            name,
            username,
            email,
            emailVerified: false,
            emailOtp: otp,
            emailOtpExpiresAt: otpExpiresAt,
            password: hashedPassword,
            phone,
            city,
            role: Role.USER,
            verificationStatus: VerificationStatus.UNVERIFIED,
            accountState: AccountState.ACTIVE,
            onlineNow: false,
        },
        omit: { password: true, emailOtp: true },
    });

    const mailResult = await sendOtpEmail({ to: email, name: user.name, otp });

    if (mailResult.delivered) {
        await prisma.auditLog.create({
            data: {
                actorId: user.id,
                actorName: user.name,
                action: `Registered account (@${user.username}) — 6-digit email OTP sent`,
                target: user.id,
                category: "auth",
            },
        });
        return {
            user,
            requiresEmailVerification: true,
            emailSent: true,
            emailProvider: mailResult.provider,
            emailError: undefined,
            accessToken: undefined,
            refreshToken: undefined,
        };
    }

    // If the host blocks SMTP or lacks an HTTPS email API key, complete registration in DB cleanly
    const verifiedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            emailVerified: true,
            emailOtp: null,
            emailOtpExpiresAt: null,
            onlineNow: true,
            lastActiveAt: new Date(),
        },
        omit: { password: true, emailOtp: true },
    });

    await prisma.auditLog.create({
        data: {
            actorId: verifiedUser.id,
            actorName: verifiedUser.name,
            action: `Registered account (@${verifiedUser.username}) — OTP skipped (${mailResult.provider}: unavailable)`,
            target: verifiedUser.id,
            category: "auth",
        },
    });

    const tokens = signTokens(verifiedUser);
    return {
        user: verifiedUser,
        requiresEmailVerification: false,
        emailSent: false,
        emailProvider: mailResult.provider,
        emailError: mailResult.error,
        ...tokens,
    };
};

const verifyEmailOtp = async (emailRaw: string, otpRaw: string) => {
    const email = emailRaw.trim().toLowerCase();
    const otp = String(otpRaw || "").trim();

    if (!/^\d{6}$/.test(otp)) {
        throw new AppError(httpStatus.BAD_REQUEST, "Please enter a valid 6-digit OTP code.");
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        throw new AppError(httpStatus.NOT_FOUND, "Account not found.");
    }
    if (user.emailVerified) {
        const tokens = signTokens(user);
        const safeUser = await prisma.user.findUnique({
            where: { id: user.id },
            omit: { password: true, emailOtp: true },
        });
        return { user: safeUser, ...tokens };
    }
    if (!user.emailOtp || !user.emailOtpExpiresAt) {
        throw new AppError(httpStatus.BAD_REQUEST, "No OTP found. Please request a new code.");
    }
    if (Date.now() > user.emailOtpExpiresAt.getTime()) {
        throw new AppError(httpStatus.BAD_REQUEST, "OTP has expired. Please resend a new code.");
    }
    if (user.emailOtp !== otp) {
        throw new AppError(httpStatus.BAD_REQUEST, "Incorrect 6-digit verification code.");
    }

    const verifiedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            emailVerified: true,
            emailOtp: null,
            emailOtpExpiresAt: null,
            onlineNow: true,
            lastActiveAt: new Date(),
        },
        omit: { password: true, emailOtp: true },
    });

    await prisma.auditLog.create({
        data: {
            actorId: user.id,
            actorName: user.name,
            action: `Email verified via 6-digit OTP`,
            target: user.id,
            category: "auth",
        },
    });

    const tokens = signTokens(user);
    return { user: verifiedUser, ...tokens };
};

const resendEmailOtp = async (emailRaw: string) => {
    const email = emailRaw.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        throw new AppError(httpStatus.NOT_FOUND, "Account not found.");
    }
    if (user.emailVerified) {
        return { alreadyVerified: true };
    }

    const otp = generateOtp6();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
        where: { id: user.id },
        data: { emailOtp: otp, emailOtpExpiresAt: otpExpiresAt },
    });

    const mailResult = await sendOtpEmail({ to: email, name: user.name, otp });
    return {
        alreadyVerified: false,
        emailSent: mailResult.delivered,
        emailProvider: mailResult.provider,
        emailError: mailResult.error,
        devOtp:
            !mailResult.delivered && config.node_env !== "production" ? otp : undefined,
    };
};

const login = async (payload: ILoginPayload) => {
    const email = payload.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
        throw new AppError(httpStatus.NOT_FOUND, "Account not found.");
    }
    if (user.accountState === AccountState.FROZEN) {
        throw new AppError(
            httpStatus.FORBIDDEN,
            "This account is currently frozen/suspended by Admin.",
        );
    }

    const matched = await bcrypt.compare(payload.password, user.password);
    if (!matched) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Incorrect password.");
    }

    // Strict Email OTP Gate — block entering profile until email is verified!
    if (!user.emailVerified) {
        throw new AppError(
            httpStatus.FORBIDDEN,
            "Email not verified. Please verify the 6-digit OTP sent to your email first.",
        );
    }

    await prisma.user.update({
        where: { id: user.id },
        data: { onlineNow: true, lastActiveAt: new Date() },
    });

    const safeUser = await prisma.user.findUnique({
        where: { id: user.id },
        omit: { password: true, emailOtp: true },
    });

    const tokens = signTokens(user);
    return { user: safeUser, ...tokens };
};

const logout = async (userId: string) => {
    await prisma.user.update({
        where: { id: userId },
        data: { onlineNow: false, lastActiveAt: new Date() },
    });
    return { loggedOut: true };
};

const getMe = async (reqUser: IRequestUser) => {
    const user = await prisma.user.findUnique({
        where: { id: reqUser.userId },
        omit: { password: true, emailOtp: true },
        include: {
            strikeLogs: { orderBy: { createdAt: "desc" } },
            reviewsReceived: {
                orderBy: { createdAt: "desc" },
                take: 10,
                include: {
                    fromUser: { select: { name: true, username: true, verificationStatus: true } },
                },
            },
        },
    });
    if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found.");
    return user;
};

const refreshToken = async (token: string) => {
    const verified = jwtUtils.verifyToken(token, config.jwt_refresh_secret);
    if (!verified.success || !verified.data) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Invalid refresh token.");
    }
    const data = verified.data as JwtPayload;
    const user = await prisma.user.findUnique({ where: { id: data.userId } });
    if (!user || user.accountState === AccountState.FROZEN || !user.emailVerified) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Account inactive, unverified, or frozen.");
    }
    const tokens = signTokens(user);
    const safeUser = await prisma.user.findUnique({
        where: { id: user.id },
        omit: { password: true, emailOtp: true },
    });
    return { ...tokens, user: safeUser };
};

export const AuthService = {
    register,
    verifyEmailOtp,
    resendEmailOtp,
    login,
    logout,
    getMe,
    refreshToken,
};

import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { JwtPayload } from "jsonwebtoken";
import { AccountState, Role, VerificationStatus } from "../../generated/prisma/enums";
import config from "../config";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";
import { jwtUtils } from "../utils/jwt";

declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                email: string;
                name: string;
                username: string;
                role: Role;
                verificationStatus: VerificationStatus;
            };
        }
    }
}

export const auth = (...requiredRoles: Role[]) => {
    return catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
        const token = req.cookies?.accessToken
            ? req.cookies.accessToken
            : req.headers.authorization?.startsWith("Bearer ")
              ? req.headers.authorization.split(" ")[1]
              : req.headers.authorization;

        if (!token) {
            throw new AppError(httpStatus.UNAUTHORIZED, "Please log in to continue.");
        }

        const verified = jwtUtils.verifyToken(token, config.jwt_access_secret);
        if (!verified.success || !verified.data) {
            throw new AppError(httpStatus.UNAUTHORIZED, "Invalid or expired session token.");
        }

        const payload = verified.data as JwtPayload;
        if (requiredRoles.length && !requiredRoles.includes(payload.role as Role)) {
            throw new AppError(httpStatus.FORBIDDEN, "You do not have permission for this action.");
        }

        const user = await prisma.user.findUnique({ where: { id: payload.userId } });
        if (!user) {
            throw new AppError(httpStatus.UNAUTHORIZED, "Account not found.");
        }

        if (!user.emailVerified) {
            throw new AppError(
                httpStatus.FORBIDDEN,
                "Please verify your 6-digit email OTP before accessing your profile.",
            );
        }

        if (user.accountState === AccountState.FROZEN) {
            throw new AppError(
                httpStatus.FORBIDDEN,
                "Your account has been permanently frozen after 3 strikes.",
            );
        }

        req.user = {
            userId: user.id,
            email: user.email,
            name: user.name,
            username: user.username,
            role: user.role,
            verificationStatus: user.verificationStatus,
        };

        next();
    });
};

export const requireVerified = (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
        return next(new AppError(httpStatus.UNAUTHORIZED, "Please log in first."));
    }
    if (
        req.user.role !== Role.ADMIN &&
        req.user.verificationStatus !== VerificationStatus.VERIFIED
    ) {
        return next(
            new AppError(
                httpStatus.FORBIDDEN,
                "Complete Identity Verification (e-KYC) before creating or joining Deal Rooms.",
            ),
        );
    }
    next();
};

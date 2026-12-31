import { Router } from "express";
import httpStatus from "http-status";
import { Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();

// Search public profiles by ID or @username
router.get(
    "/search",
    catchAsync(async (req, res) => {
        const q = String(req.query.q || "").trim().replace(/^@/, "");
        const users = await prisma.user.findMany({
            where: {
                role: Role.USER,
                ...(q
                    ? {
                          OR: [
                              { id: { contains: q, mode: "insensitive" } },
                              { username: { contains: q, mode: "insensitive" } },
                              { name: { contains: q, mode: "insensitive" } },
                          ],
                      }
                    : {}),
            },
            select: {
                id: true,
                username: true,
                name: true,
                city: true,
                verificationStatus: true,
                accountState: true,
                strikes: true,
                reliabilityScore: true,
                successfulSales: true,
                successfulPurchases: true,
                disputeCount: true,
                refundCount: true,
                verifiedReviewsCount: true,
                avgRating: true,
                createdAt: true,
                reviewsReceived: {
                    orderBy: { createdAt: "desc" },
                    take: 3,
                    include: { fromUser: { select: { name: true, verificationStatus: true } } },
                },
            },
            take: 25,
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Profiles fetched.",
            data: users,
        });
    }),
);

// Public single profile lookup by ID or @username
router.get(
    "/:idOrUsername",
    catchAsync(async (req, res) => {
        const raw = String(req.params.idOrUsername).replace(/^@/, "");
        const user = await prisma.user.findFirst({
            where: { OR: [{ id: raw }, { username: { equals: raw, mode: "insensitive" } }] },
            select: {
                id: true,
                username: true,
                name: true,
                city: true,
                verificationStatus: true,
                accountState: true,
                strikes: true,
                reliabilityScore: true,
                successfulSales: true,
                successfulPurchases: true,
                disputeCount: true,
                refundCount: true,
                verifiedReviewsCount: true,
                avgRating: true,
                createdAt: true,
                reviewsReceived: {
                    orderBy: { createdAt: "desc" },
                    take: 10,
                    include: { fromUser: { select: { name: true, username: true, verificationStatus: true } } },
                },
            },
        });
        if (!user) throw new AppError(httpStatus.NOT_FOUND, "Profile not found.");
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Public profile fetched.",
            data: user,
        });
    }),
);

// Admin: full user directory (includes unmasked NID for compliance oversight)
router.get(
    "/",
    auth(Role.ADMIN),
    catchAsync(async (_req, res) => {
        const users = await prisma.user.findMany({
            omit: { password: true },
            orderBy: { createdAt: "desc" },
            include: { strikeLogs: { orderBy: { createdAt: "desc" } } },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "All users fetched.",
            data: users,
        });
    }),
);

export const UserRoutes = router;

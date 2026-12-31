import { Router } from "express";
import httpStatus from "http-status";
import { AccountState, DealStatus, NotificationType, Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { computeReliabilityScore } from "../../utils/reliability";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();
router.use(auth(Role.ADMIN));

// Dashboard overview stats
router.get(
    "/overview",
    catchAsync(async (_req, res) => {
        const [totalUsers, activeUsers, pendingKyc, openDisputes, totalRooms, flaggedUsers] =
            await Promise.all([
                prisma.user.count(),
                prisma.user.count({ where: { onlineNow: true } }),
                prisma.verificationSubmission.count({ where: { status: "PENDING" } }),
                prisma.disputeRecord.count({ where: { status: { not: "RESOLVED" } } }),
                prisma.dealRoom.count(),
                prisma.user.count({ where: { strikes: { gte: 2 } } }),
            ]);
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Admin overview loaded.",
            data: { totalUsers, activeUsers, pendingKyc, openDisputes, totalRooms, flaggedUsers },
        });
    }),
);

// Progressive 3-strike system (1=Yellow, 2=Orange, 3=Deep Crimson / Permanent Ban Recommended)
router.post(
    "/users/:id/strike",
    catchAsync(async (req, res) => {
        const user = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
        if (!user || user.role === Role.ADMIN) {
            throw new AppError(httpStatus.BAD_REQUEST, "Cannot strike this account.");
        }
        const strikeNum = Math.min(3, user.strikes + 1);
        const reason = String(req.body.reason || "Confirmed policy violation");
        const score = computeReliabilityScore({
            verified: user.verificationStatus === "VERIFIED",
            successfulSales: user.successfulSales,
            successfulPurchases: user.successfulPurchases,
            disputeCount: user.disputeCount,
            refundCount: user.refundCount,
            avgRating: user.avgRating,
            createdAt: user.createdAt,
            strikes: strikeNum,
        });

        await prisma.strikeLog.create({
            data: { userId: user.id, adminId: req.user!.userId, strikeNum, reason },
        });
        const updated = await prisma.user.update({
            where: { id: user.id },
            data: { strikes: strikeNum, reliabilityScore: score },
            omit: { password: true },
        });

        await prisma.notification.create({
            data: {
                toUserId: user.id,
                fromName: "TrustMarket Compliance",
                type: NotificationType.WARNING,
                title: `Strike ${strikeNum}/3 Issued`,
                message:
                    strikeNum >= 3
                        ? `${reason}. Recommended for permanent ban.`
                        : `${reason}. Warning color updated.`,
            },
        });

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message:
                strikeNum >= 3
                    ? "Strike 3/3 issued. Account recommended for permanent ban."
                    : `Strike ${strikeNum}/3 issued.`,
            data: { user: updated, recommendPermanentBan: strikeNum >= 3 },
        });
    }),
);

// Permanently freeze account & hold all active deal rooms
router.post(
    "/users/:id/freeze",
    catchAsync(async (req, res) => {
        const user = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
        if (!user || user.role === Role.ADMIN) {
            throw new AppError(httpStatus.BAD_REQUEST, "Cannot freeze this account.");
        }
        await prisma.user.update({
            where: { id: user.id },
            data: { accountState: AccountState.FROZEN, onlineNow: false },
        });
        await prisma.dealRoom.updateMany({
            where: {
                OR: [{ sellerId: user.id }, { buyerId: user.id }],
                status: { notIn: [DealStatus.COMPLETED, DealStatus.REFUNDED] },
            },
            data: {
                status: DealStatus.HELD,
                closedReason: `Account (${user.name}) permanently frozen by Admin. Activity held.`,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Account permanently frozen & active deals placed on hold.",
            data: { userId: user.id, accountState: AccountState.FROZEN },
        });
    }),
);

// Unfreeze / lift suspension on a blocked or frozen account
router.post(
    "/users/:id/unfreeze",
    catchAsync(async (req, res) => {
        const user = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
        if (!user || user.role === Role.ADMIN) {
            throw new AppError(httpStatus.BAD_REQUEST, "Cannot unfreeze this account.");
        }

        const resetStrikes = req.body?.resetStrikes === true;
        const nextStrikes = resetStrikes ? 0 : Math.min(user.strikes, 2);

        const updated = await prisma.user.update({
            where: { id: user.id },
            data: {
                accountState: AccountState.ACTIVE,
                strikes: nextStrikes,
                reliabilityScore: computeReliabilityScore({
                    verified: user.verificationStatus === "VERIFIED",
                    successfulSales: user.successfulSales,
                    successfulPurchases: user.successfulPurchases,
                    disputeCount: user.disputeCount,
                    refundCount: user.refundCount,
                    avgRating: user.avgRating,
                    createdAt: user.createdAt,
                    strikes: nextStrikes,
                }),
            },
            omit: { password: true, emailOtp: true },
        });

        await prisma.dealRoom.updateMany({
            where: {
                OR: [{ sellerId: user.id }, { buyerId: user.id }],
                status: DealStatus.HELD,
            },
            data: {
                status: DealStatus.PROPOSAL_LOCKED,
                closedReason: null,
            },
        });

        await prisma.notification.create({
            data: {
                toUserId: user.id,
                fromName: "TrustMarket Admin",
                type: NotificationType.SYSTEM,
                title: "Account Restored",
                message: "Your suspension has been lifted by Admin. You can sign in again.",
            },
        });

        await prisma.auditLog.create({
            data: {
                actorId: req.user!.userId,
                actorName: req.user!.name,
                action: `Lifted suspension / unfroze account ${user.name}${resetStrikes ? " (strikes reset to 0)" : ""}`,
                target: user.id,
                category: "security",
            },
        });

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Account unfrozen and suspension lifted successfully.",
            data: updated,
        });
    }),
);

// Full UNMASKED Legal Incident Report Dossier for Police / Cyber Crime Unit PDF
router.get(
    "/disputes/:id/legal-report",
    catchAsync(async (req, res) => {
        const dispute = await prisma.disputeRecord.findUnique({
            where: { id: String(req.params.id) },
            include: {
                buyer: { omit: { password: true }, include: { strikeLogs: true } },
                seller: { omit: { password: true }, include: { strikeLogs: true } },
                evidenceItems: true,
                room: {
                    include: {
                        proposalFields: true,
                        checklistItems: true,
                        messages: { orderBy: { createdAt: "asc" } },
                    },
                },
            },
        });
        if (!dispute) throw new AppError(httpStatus.NOT_FOUND, "Dispute not found.");
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Unmasked Police / Cyber Crime dossier generated.",
            data: dispute,
        });
    }),
);

router.get(
    "/audit-logs",
    catchAsync(async (_req, res) => {
        const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Audit logs loaded.",
            data: logs,
        });
    }),
);

export const AdminRoutes = router;

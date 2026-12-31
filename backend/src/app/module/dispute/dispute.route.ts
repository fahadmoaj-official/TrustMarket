import { Router } from "express";
import httpStatus from "http-status";
import {
    AccountState,
    DealStatus,
    DisputeResolution,
    EvidenceType,
    NotificationType,
    Role,
    SenderRole,
} from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { computeReliabilityScore } from "../../utils/reliability";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();

// Open a complaint (blocked if 6h auto-released OR purchased duration expired!)
router.post(
    "/",
    auth(Role.USER),
    catchAsync(async (req, res) => {
        const { roomId, reason, description, evidence } = req.body;
        const room = await prisma.dealRoom.findUnique({ where: { id: String(roomId) } });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Deal room not found.");

        const isBuyer = room.buyerId === req.user!.userId;
        const isSeller = room.sellerId === req.user!.userId;
        if (!isBuyer && !isSeller) {
            throw new AppError(httpStatus.FORBIDDEN, "Only participants of this deal can complain.");
        }
        if (room.autoReleased) {
            throw new AppError(
                httpStatus.BAD_REQUEST,
                "Deal closed permanently after 6-hour timer expired. No complaint accepted.",
            );
        }
        if (Date.now() > room.validUntil.getTime()) {
            throw new AppError(
                httpStatus.BAD_REQUEST,
                `The ${room.durationDays}-day duration has expired. Complaints are closed.`,
            );
        }

        const dispute = await prisma.disputeRecord.create({
            data: {
                roomId: room.id,
                buyerId: room.buyerId || req.user!.userId,
                sellerId: room.sellerId,
                reason: String(reason),
                description: String(description),
                autoReleasedDeal: room.autoReleased,
                evidenceItems: {
                    create: (Array.isArray(evidence) ? evidence : []).map(
                        (e: { label: string; fileName: string; previewUrl?: string; note: string; type?: string }) => ({
                            roomId: room.id,
                            submittedById: req.user!.userId,
                            submittedByRole: isSeller ? SenderRole.SELLER : SenderRole.BUYER,
                            submittedByName: req.user!.name,
                            label: e.label,
                            fileName: e.fileName,
                            previewUrl: e.previewUrl || null,
                            type: EvidenceType.SCREENSHOT,
                            note: e.note,
                        }),
                    ),
                },
            },
            include: { evidenceItems: true },
        });

        await prisma.dealRoom.update({
            where: { id: room.id },
            data: { status: DealStatus.DISPUTED },
        });

        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: "Complaint filed. Escrow held pending Admin review.",
            data: dispute,
        });
    }),
);

// Logged-in user's own disputes ONLY (never leaked to public!)
router.get(
    "/mine",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const userId = req.user!.userId;
        const disputes = await prisma.disputeRecord.findMany({
            where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
            orderBy: { createdAt: "desc" },
            include: {
                room: { select: { id: true, code: true, title: true, price: true, category: true, autoReleased: true } },
                buyer: { select: { id: true, name: true, username: true, strikes: true } },
                seller: { select: { id: true, name: true, username: true, strikes: true } },
                evidenceItems: true,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Your disputes loaded.",
            data: disputes,
        });
    }),
);

// Admin: all disputes
router.get(
    "/",
    auth(Role.ADMIN),
    catchAsync(async (_req, res) => {
        const disputes = await prisma.disputeRecord.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                room: { select: { id: true, code: true, title: true, price: true, category: true, autoReleased: true, sellerSelfieUrl: true, buyerSelfieUrl: true } },
                buyer: { select: { id: true, name: true, username: true, strikes: true } },
                seller: { select: { id: true, name: true, username: true, strikes: true } },
                evidenceItems: true,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "All disputes loaded.",
            data: disputes,
        });
    }),
);

// Dual-party evidence upload
router.post(
    "/:id/evidence",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const dispute = await prisma.disputeRecord.findUnique({ where: { id: String(req.params.id) } });
        if (!dispute) throw new AppError(httpStatus.NOT_FOUND, "Dispute not found.");
        const isSeller = req.user!.userId === dispute.sellerId;
        const isBuyer = req.user!.userId === dispute.buyerId;
        if (!isSeller && !isBuyer && req.user!.role !== Role.ADMIN) {
            throw new AppError(httpStatus.FORBIDDEN, "Not authorized for this dispute.");
        }
        const ev = await prisma.evidenceItem.create({
            data: {
                roomId: dispute.roomId,
                disputeId: dispute.id,
                submittedById: req.user!.userId,
                submittedByRole: isSeller ? SenderRole.SELLER : SenderRole.BUYER,
                submittedByName: req.user!.name,
                label: String(req.body.label || "Supporting Proof"),
                fileName: String(req.body.fileName || "proof.png"),
                previewUrl: req.body.previewUrl || null,
                type: EvidenceType.SCREENSHOT,
                note: String(req.body.note || ""),
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: "Evidence attached.",
            data: ev,
        });
    }),
);

// Admin resolves dispute (updates room status, issues strikes / freezes account in DB!)
router.patch(
    "/:id/resolve",
    auth(Role.ADMIN),
    catchAsync(async (req, res) => {
        const { resolution, adminNote } = req.body as {
            resolution: DisputeResolution;
            adminNote?: string;
        };
        const existing = await prisma.disputeRecord.findUnique({ where: { id: String(req.params.id) } });
        if (!existing) throw new AppError(httpStatus.NOT_FOUND, "Dispute not found.");

        const note = String(adminNote || "Resolved by Admin");
        const updated = await prisma.disputeRecord.update({
            where: { id: existing.id },
            data: { status: "RESOLVED", resolution, adminNote: note },
        });

        const nextRoomStatus =
            resolution === DisputeResolution.REFUND_BUYER
                ? DealStatus.REFUNDED
                : resolution === DisputeResolution.ACCOUNT_FROZEN
                    ? DealStatus.HELD
                    : DealStatus.COMPLETED;

        await prisma.dealRoom.update({
            where: { id: existing.roomId },
            data: { status: nextRoomStatus, closedReason: `Admin resolution: ${resolution} — ${note}` },
        });

        if (resolution === DisputeResolution.STRIKE_SELLER || resolution === DisputeResolution.STRIKE_BUYER) {
            const targetId = resolution === DisputeResolution.STRIKE_SELLER ? existing.sellerId : existing.buyerId;
            const target = await prisma.user.findUnique({ where: { id: targetId } });
            if (target && target.role !== Role.ADMIN) {
                const strikeNum = Math.min(3, target.strikes + 1);
                const score = computeReliabilityScore({
                    verified: target.verificationStatus === "VERIFIED",
                    successfulSales: target.successfulSales,
                    successfulPurchases: target.successfulPurchases,
                    disputeCount: target.disputeCount + 1,
                    refundCount: target.refundCount,
                    avgRating: target.avgRating,
                    createdAt: target.createdAt,
                    strikes: strikeNum,
                });
                await prisma.strikeLog.create({
                    data: { userId: target.id, adminId: req.user!.userId, strikeNum, reason: note },
                });
                await prisma.user.update({
                    where: { id: target.id },
                    data: { strikes: strikeNum, disputeCount: { increment: 1 }, reliabilityScore: score },
                });
                await prisma.notification.create({
                    data: {
                        toUserId: target.id,
                        fromName: "TrustMarket Compliance",
                        type: NotificationType.WARNING,
                        title: `Strike ${strikeNum}/3 Issued`,
                        message: note,
                    },
                });
            }
        }

        if (resolution === DisputeResolution.ACCOUNT_FROZEN) {
            await prisma.user.update({
                where: { id: existing.sellerId },
                data: { accountState: AccountState.FROZEN, onlineNow: false },
            });
        }

        await prisma.auditLog.create({
            data: {
                actorId: req.user!.userId,
                actorName: req.user!.name,
                action: `Resolved dispute ${existing.id} (${resolution})`,
                target: existing.roomId,
                category: "dispute",
            },
        });

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Dispute resolved & saved to database.",
            data: updated,
        });
    }),
);

export const DisputeRoutes = router;

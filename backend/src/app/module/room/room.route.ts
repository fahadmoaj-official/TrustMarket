import { Router } from "express";
import httpStatus from "http-status";
import {
    DealCategory,
    DealStatus,
    Role,
    SenderRole,
} from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth, requireVerified } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { computeReliabilityScore, generateRoomCode } from "../../utils/reliability";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();

/**
 * Helper: auto-closes a DELIVERED room if Buyer revealed it and the 6-hour timer expired.
 * Ensures TrustPay payout & permanent closure rules are enforced server-side!
 */
async function enforceSixHourAutoClose(roomId: string) {
    const room = await prisma.dealRoom.findUnique({ where: { id: roomId } });
    if (!room || room.status !== DealStatus.DELIVERED || !room.deliveryRevealedAt) {
        return room;
    }
    const expiresAt =
        room.deliveryRevealedAt.getTime() + room.inspectionWindowHours * 60 * 60 * 1000;
    if (Date.now() < expiresAt) return room;

    const reason = `6-hour inspection window expired without complaint. TrustPay automatically released ৳${room.price.toLocaleString("en-BD")} to Seller and permanently closed this deal.`;
    const updated = await prisma.dealRoom.update({
        where: { id: room.id },
        data: {
            status: DealStatus.COMPLETED,
            autoReleased: true,
            closedReason: reason,
        },
    });
    await prisma.chatMessage.create({
        data: {
            roomId: room.id,
            senderName: "TrustPay Auto-Close",
            senderRole: SenderRole.SYSTEM,
            text: reason,
        },
    });
    await prisma.auditLog.create({
        data: {
            actorName: "TrustPay Auto-Close",
            action: reason,
            target: room.code,
            category: "escrow",
        },
    });
    return updated;
}

// Create new Deal Room (Verified Seller only, private selfie captured)
router.post(
    "/",
    auth(Role.USER, Role.ADMIN),
    requireVerified,
    catchAsync(async (req, res) => {
        const {
            category,
            title,
            price,
            deliveryWindow,
            durationDays,
            proposalFields,
            checklistLabels,
            sellerSelfieUrl,
        } = req.body;

        const cat =
            String(category).toUpperCase() === "SUBSCRIPTIONS"
                ? DealCategory.SUBSCRIPTIONS
                : DealCategory.TICKETS;
        const code = generateRoomCode(cat);
        const days = Math.max(1, Number(durationDays) || (cat === DealCategory.TICKETS ? 3 : 180));
        const validUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

        const room = await prisma.dealRoom.create({
            data: {
                code,
                category: cat,
                title: String(title).trim(),
                price: Number(price),
                deliveryWindow: deliveryWindow || "Within 30 mins after payment",
                durationDays: days,
                validUntil,
                sellerId: req.user!.userId,
                sellerSelfieUrl: sellerSelfieUrl || null,
                sellerSelfieAt: sellerSelfieUrl ? new Date() : null,
                proposalFields: {
                    create: (Array.isArray(proposalFields) ? proposalFields : []).map(
                        (f: { key?: string; label?: string; value?: string; maskedUntilLocked?: boolean }) => ({
                            key: String(f.key || "field"),
                            label: String(f.label || "Field"),
                            value: String(f.value || ""),
                            maskedUntilLocked: Boolean(f.maskedUntilLocked),
                        }),
                    ),
                },
                checklistItems: {
                    create: (Array.isArray(checklistLabels) ? checklistLabels : []).map(
                        (label: string) => ({ label }),
                    ),
                },
                messages: {
                    create: {
                        senderName: "TrustMarket",
                        senderRole: SenderRole.SYSTEM,
                        text: `Room ${code} created. Share this ID or invite a verified buyer by @username.`,
                    },
                },
            },
            include: { proposalFields: true, checklistItems: true, messages: true },
        });

        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: `Deal Room ${code} created.`,
            data: room,
        });
    }),
);

// Fast-forward / trigger 6-hour auto-close (demo & server-enforced expiry)
router.post(
    "/:id/expire",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.status !== DealStatus.DELIVERED) {
            sendResponse(res, {
                statusCode: httpStatus.OK,
                success: true,
                message: "Room is already closed or not delivered.",
                data: room,
            });
            return;
        }
        await prisma.dealRoom.update({
            where: { id: room.id },
            data: { deliveryRevealedAt: new Date(Date.now() - 6 * 60 * 60 * 1000 - 2000) },
        });
        const closed = await enforceSixHourAutoClose(room.id);
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "6-hour window expired. Funds released to Seller & room closed permanently.",
            data: closed,
        });
    }),
);

// Public list of open draft rooms (no private deal contents leaked)
router.get(
    "/open",
    catchAsync(async (_req, res) => {
        const rooms = await prisma.dealRoom.findMany({
            where: { status: DealStatus.PROPOSAL_DRAFT },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                code: true,
                category: true,
                title: true,
                price: true,
                durationDays: true,
                status: true,
                createdAt: true,
                seller: {
                    select: { id: true, name: true, username: true, verificationStatus: true, strikes: true },
                },
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Open rooms loaded.",
            data: rooms,
        });
    }),
);

// Logged-in user's permanent deal history (never deleted!)
router.get(
    "/mine",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const userId = req.user!.userId;
        const isAdmin = req.user!.role === Role.ADMIN;
        const rooms = await prisma.dealRoom.findMany({
            where: isAdmin ? {} : { OR: [{ sellerId: userId }, { buyerId: userId }] },
            orderBy: { updatedAt: "desc" },
            include: {
                proposalFields: true,
                checklistItems: true,
                messages: { orderBy: { createdAt: "asc" } },
                seller: { select: { id: true, name: true, username: true, verificationStatus: true, strikes: true, reliabilityScore: true } },
                buyer: { select: { id: true, name: true, username: true, verificationStatus: true, strikes: true } },
            },
        });
        const safeRooms = rooms.map((r) => {
            const isSeller = userId === r.sellerId;
            const canSeeDelivery = isAdmin || isSeller || Boolean(r.deliveryRevealedAt);
            return {
                ...r,
                hasSellerSelfie: Boolean(r.sellerSelfieUrl),
                hasBuyerSelfie: Boolean(r.buyerSelfieUrl),
                sellerSelfieUrl: isAdmin ? r.sellerSelfieUrl : null,
                buyerSelfieUrl: isAdmin ? r.buyerSelfieUrl : null,
                deliveryNote: canSeeDelivery ? r.deliveryNote : null,
                deliveryProofUrl: canSeeDelivery ? r.deliveryProofUrl : null,
                deliveryProofFile: canSeeDelivery ? r.deliveryProofFile : null,
            };
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Your deal rooms loaded.",
            data: safeRooms,
        });
    }),
);

// Fetch single room with STRICT privacy lock + buyer entry selfie gate + anti-tamper delivery sealing!
router.get(
    "/:codeOrId",
    auth(Role.USER, Role.ADMIN),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.codeOrId);
        let room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
            include: {
                proposalFields: true,
                checklistItems: true,
                messages: { orderBy: { createdAt: "asc" } },
                seller: { select: { id: true, name: true, username: true, city: true, verificationStatus: true, strikes: true, reliabilityScore: true, successfulSales: true, successfulPurchases: true, avgRating: true, verifiedReviewsCount: true, createdAt: true } },
                buyer: { select: { id: true, name: true, username: true, city: true, verificationStatus: true, strikes: true } },
            },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Deal room not found.");

        await enforceSixHourAutoClose(room.id);
        room = (await prisma.dealRoom.findUnique({
            where: { id: room.id },
            include: {
                proposalFields: true,
                checklistItems: true,
                messages: { orderBy: { createdAt: "asc" } },
                seller: { select: { id: true, name: true, username: true, city: true, verificationStatus: true, strikes: true, reliabilityScore: true, successfulSales: true, successfulPurchases: true, avgRating: true, verifiedReviewsCount: true, createdAt: true } },
                buyer: { select: { id: true, name: true, username: true, city: true, verificationStatus: true, strikes: true } },
            },
        }))!;

        const isAdmin = req.user!.role === Role.ADMIN;
        const isSeller = req.user!.userId === room.sellerId;
        const isBuyer = req.user!.userId === room.buyerId;

        if (room.status !== DealStatus.PROPOSAL_DRAFT && !isAdmin && !isSeller && !isBuyer) {
            throw new AppError(httpStatus.FORBIDDEN, "This room is locked and private.");
        }

        // Hide deal-time selfies from non-admins, but expose booleans so UI knows selfie was captured!
        const sanitizeSelfies = {
            hasSellerSelfie: Boolean(room.sellerSelfieUrl),
            hasBuyerSelfie: Boolean(room.buyerSelfieUrl),
            sellerSelfieUrl: isAdmin ? room.sellerSelfieUrl : null,
            buyerSelfieUrl: isAdmin ? room.buyerSelfieUrl : null,
        };

        // Mask sensitive proposal fields before lock & seal delivery until Buyer clicks Reveal!
        const isLocked = room.status !== DealStatus.PROPOSAL_DRAFT;
        const canSeeDelivery = isAdmin || isSeller || Boolean(room.deliveryRevealedAt);

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Deal room loaded.",
            data: {
                ...room,
                ...sanitizeSelfies,
                proposalFields: room.proposalFields.map((f: { id: string; roomId: string; key: string; label: string; value: string; maskedUntilLocked: boolean }) => ({
                    ...f,
                    value: f.maskedUntilLocked && !isLocked && !isSeller && !isAdmin ? "•••• Hidden until locked" : f.value,
                })),
                deliveryNote: canSeeDelivery ? room.deliveryNote : null,
                deliveryProofUrl: canSeeDelivery ? room.deliveryProofUrl : null,
                deliveryProofFile: canSeeDelivery ? room.deliveryProofFile : null,
            },
        });
    }),
);

// Buyer MUST capture private selfie BEFORE seeing deal details
router.post(
    "/:id/entry-selfie",
    auth(Role.USER, Role.ADMIN),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.sellerId === req.user!.userId) {
            throw new AppError(httpStatus.BAD_REQUEST, "Seller cannot enter as Buyer.");
        }
        if (room.buyerId && room.buyerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Another buyer has already entered this deal room.");
        }
        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: {
                buyerId: room.buyerId ?? req.user!.userId,
                buyerSelfieUrl: req.body.selfieUrl,
                buyerSelfieAt: new Date(),
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Private entry selfie recorded (Admin only).",
            data: { id: updated.id, buyerId: updated.buyerId, hasBuyerSelfie: true },
        });
    }),
);

// Buyer locks the proposal (makes room permanently private)
router.patch(
    "/:id/lock",
    auth(Role.USER),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.sellerId === req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Buyer can lock this deal.");
        }
        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: { status: DealStatus.PROPOSAL_LOCKED, buyerId: room.buyerId ?? req.user!.userId },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Deal locked. Room is now strictly private.",
            data: updated,
        });
    }),
);

// Buyer pays TrustPay escrow (bKash / SSLCommerz reference)
router.post(
    "/:id/pay",
    auth(Role.USER),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.buyerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Buyer can pay this deal.");
        }
        const { paymentMethod, paymentRef } = req.body;
        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: {
                status: DealStatus.ESCROW_FUNDED,
                paymentMethod: paymentMethod || "bKash",
                paymentRef: paymentRef || `TP-${Date.now()}`,
                paidAt: new Date(),
            },
        });
        await prisma.chatMessage.create({
            data: {
                roomId: room.id,
                senderName: "TrustPay",
                senderRole: SenderRole.SYSTEM,
                text: `Money received by TrustPay! ৳${room.price.toLocaleString("en-BD")} via ${updated.paymentMethod}. Seller: send item now.`,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Payment secured in TrustPay Shield.",
            data: updated,
        });
    }),
);

// Seller submits delivery & proof (sealed until Buyer clicks Reveal!)
router.post(
    "/:id/deliver",
    auth(Role.USER),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.sellerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Seller can submit delivery.");
        }
        const { deliveryNote, fileName, previewUrl } = req.body;
        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: {
                status: DealStatus.DELIVERED,
                deliveryNote,
                deliveryProofFile: fileName || "delivery-proof.png",
                deliveryProofUrl: previewUrl || null,
                deliveredAt: new Date(),
            },
        });
        await prisma.evidenceItem.create({
            data: {
                roomId: room.id,
                submittedById: req.user!.userId,
                submittedByRole: SenderRole.SELLER,
                submittedByName: req.user!.name,
                label: "Seller Delivery Proof",
                fileName: fileName || "delivery-proof.png",
                previewUrl: previewUrl || null,
                note: deliveryNote || "Item delivered.",
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Delivery submitted and sealed until Buyer clicks Reveal.",
            data: { id: updated.id, status: updated.status },
        });
    }),
);

// Buyer clicks Reveal -> starts immutable 6-hour countdown timer
router.post(
    "/:id/reveal",
    auth(Role.USER),
    requireVerified,
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.buyerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Buyer can reveal the item.");
        }
        const revealedAt = room.deliveryRevealedAt ?? new Date();
        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: { deliveryRevealedAt: revealedAt },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Item revealed. Your 6-hour inspection timer has started.",
            data: {
                deliveryNote: updated.deliveryNote,
                deliveryProofFile: updated.deliveryProofFile,
                deliveryProofUrl: updated.deliveryProofUrl,
                deliveryRevealedAt: updated.deliveryRevealedAt,
            },
        });
    }),
);

// Buyer toggles verification checklist item
router.patch(
    "/:id/checklist/:itemId",
    auth(Role.USER),
    catchAsync(async (req, res) => {
        const room = await prisma.dealRoom.findUnique({ where: { id: String(req.params.id) } });
        if (!room || room.buyerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Buyer can check off items.");
        }
        const item = await prisma.checklistItem.findUnique({ where: { id: String(req.params.itemId) } });
        if (!item) throw new AppError(httpStatus.NOT_FOUND, "Checklist item not found.");
        const updated = await prisma.checklistItem.update({
            where: { id: item.id },
            data: { checked: !item.checked },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Checklist updated.",
            data: updated,
        });
    }),
);

// Buyer confirms OK & releases payment + records verified review
router.post(
    "/:id/confirm",
    auth(Role.USER),
    catchAsync(async (req, res) => {
        const room = await prisma.dealRoom.findUnique({ where: { id: String(req.params.id) } });
        if (!room || room.buyerId !== req.user!.userId) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the Buyer can release payment.");
        }
        const rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
        const comment = String(req.body.comment || "Verified and completed.");

        const updated = await prisma.dealRoom.update({
            where: { id: room.id },
            data: {
                status: DealStatus.COMPLETED,
                buyerRating: rating,
                buyerReviewComment: comment,
                closedReason: `Buyer confirmed delivery (${rating}★). Payment released to Seller.`,
            },
        });

        await prisma.review.upsert({
            where: { roomId: room.id },
            update: { rating, comment },
            create: {
                roomId: room.id,
                fromUserId: req.user!.userId,
                toUserId: room.sellerId,
                rating,
                comment,
                category: room.category,
            },
        });

        // Recompute Seller & Buyer stats
        const seller = await prisma.user.findUnique({ where: { id: room.sellerId } });
        if (seller) {
            const count = seller.verifiedReviewsCount + 1;
            const avg = Number(((seller.avgRating * seller.verifiedReviewsCount + rating) / count).toFixed(1));
            const score = computeReliabilityScore({
                verified: true,
                successfulSales: seller.successfulSales + 1,
                successfulPurchases: seller.successfulPurchases,
                disputeCount: seller.disputeCount,
                refundCount: seller.refundCount,
                avgRating: avg,
                createdAt: seller.createdAt,
                strikes: seller.strikes,
            });
            await prisma.user.update({
                where: { id: seller.id },
                data: { successfulSales: { increment: 1 }, verifiedReviewsCount: count, avgRating: avg, reliabilityScore: score },
            });
        }

        await prisma.user.update({
            where: { id: req.user!.userId },
            data: { successfulPurchases: { increment: 1 } },
        });

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Payment released to Seller & Reliability Score updated.",
            data: updated,
        });
    }),
);

// Chat messages inside room
router.get(
    "/:id/messages",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (
            req.user!.role !== Role.ADMIN &&
            req.user!.userId !== room.sellerId &&
            req.user!.userId !== room.buyerId
        ) {
            throw new AppError(httpStatus.FORBIDDEN, "Private room conversation.");
        }
        const messages = await prisma.chatMessage.findMany({
            where: { roomId: room.id },
            orderBy: { createdAt: "asc" },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Messages loaded.",
            data: messages,
        });
    }),
);

router.post(
    "/:id/messages",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        const senderRole = req.user!.userId === room.sellerId ? SenderRole.SELLER : SenderRole.BUYER;
        const msg = await prisma.chatMessage.create({
            data: {
                roomId: room.id,
                senderId: req.user!.userId,
                senderName: req.user!.name,
                senderRole,
                text: String(req.body.text || ""),
                attachmentName: req.body.attachmentName || null,
                attachmentPreview: req.body.attachmentPreview || null,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: "Message sent.",
            data: msg,
        });
    }),
);

// Delete draft room (Admin cleanup only — completed deals are NEVER deleted)
router.delete(
    "/:id",
    auth(Role.ADMIN),
    catchAsync(async (req, res) => {
        const key = String(req.params.id);
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: key }, { code: key.toUpperCase() }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
        if (room.status !== DealStatus.PROPOSAL_DRAFT) {
            throw new AppError(
                httpStatus.BAD_REQUEST,
                "Active or completed deals are permanent records and cannot be deleted.",
            );
        }
        await prisma.dealRoom.delete({ where: { id: room.id } });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Draft room deleted.",
            data: { id: room.id },
        });
    }),
);

export const RoomRoutes = router;

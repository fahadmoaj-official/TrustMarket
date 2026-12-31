import { Router } from "express";
import httpStatus from "http-status";
import { NotificationType, Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth, requireVerified } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();

// Invite another user into an open Deal Room by userId or @username
router.post(
    "/invite",
    auth(Role.USER, Role.ADMIN),
    requireVerified,
    catchAsync(async (req, res) => {
        const { roomIdOrCode, targetIdOrUsername } = req.body;
        const room = await prisma.dealRoom.findFirst({
            where: { OR: [{ id: roomIdOrCode }, { code: roomIdOrCode }] },
        });
        if (!room) throw new AppError(httpStatus.NOT_FOUND, "Deal room not found.");
        if (room.sellerId !== req.user!.userId && req.user!.role !== Role.ADMIN) {
            throw new AppError(httpStatus.FORBIDDEN, "Only the room Seller can send invites.");
        }

        const cleanTarget = String(targetIdOrUsername || "").replace(/^@/, "");
        const target = await prisma.user.findFirst({
            where: {
                OR: [
                    { id: cleanTarget },
                    { username: { equals: cleanTarget, mode: "insensitive" } },
                ],
            },
        });
        if (!target) throw new AppError(httpStatus.NOT_FOUND, "Target user not found.");

        const notification = await prisma.notification.create({
            data: {
                toUserId: target.id,
                fromName: req.user!.name,
                type: NotificationType.INVITE,
                title: `Invited to Deal Room ${room.code}`,
                message: `${req.user!.name} invited you to "${room.title}" (৳${room.price.toLocaleString("en-BD")}).`,
                roomCode: room.code,
            },
        });

        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: `Invite sent to @${target.username}.`,
            data: notification,
        });
    }),
);

router.get(
    "/mine",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const list = await prisma.notification.findMany({
            where: { toUserId: req.user!.userId },
            orderBy: { createdAt: "desc" },
            take: 40,
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Notifications fetched.",
            data: list,
        });
    }),
);

router.patch(
    "/:id/read",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const updated = await prisma.notification.update({
            where: { id: String(req.params.id), toUserId: req.user!.userId },
            data: { read: true },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Marked as read.",
            data: updated,
        });
    }),
);

export const NotificationRoutes = router;

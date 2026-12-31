import { Router } from "express";
import httpStatus from "http-status";
import { GovApiStatus, NotificationType, Role, VerificationStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middleware/checkAuth";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { computeReliabilityScore, maskNid } from "../../utils/reliability";
import { sendResponse } from "../../utils/sendResponse";

const router = Router();

// User submits live-camera e-KYC (NID front/back + 3 live face shots)
router.post(
    "/submit",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const userId = req.user!.userId;
        const {
            fullName,
            email,
            phone,
            city,
            nidNumber,
            nidFrontUrl,
            nidBackUrl,
            selfieCenterUrl,
            selfieLeftUrl,
            selfieRightUrl,
            livenessChecks,
        } = req.body;

        if (!nidNumber || !nidFrontUrl || !nidBackUrl || !selfieCenterUrl) {
            throw new AppError(
                httpStatus.BAD_REQUEST,
                "NID number, front/back photos, and live face shots are required.",
            );
        }

        const govRef = `BD-NID-${Math.floor(100000 + Math.random() * 899999)}`;
        const matchScore = Number((96.4 + Math.random() * 3.1).toFixed(1));

        const submission = await prisma.verificationSubmission.create({
            data: {
                userId,
                fullName: fullName || req.user!.name,
                email: email || req.user!.email,
                phone: phone || "",
                city: city || "Dhaka",
                nidNumber: String(nidNumber).trim(),
                nidFrontUrl,
                nidBackUrl,
                selfieCenterUrl,
                selfieLeftUrl: selfieLeftUrl || selfieCenterUrl,
                selfieRightUrl: selfieRightUrl || selfieCenterUrl,
                livenessChecks: Array.isArray(livenessChecks)
                    ? livenessChecks
                    : ["Center Look & Blink", "Left Angle", "Right Angle"],
                matchScore,
                govApiStatus: GovApiStatus.MATCHED, // Simulated BD Gov NID match
                govApiRef: govRef,
                govApiCheckedAt: new Date(),
                status: VerificationStatus.PENDING,
            },
        });

        await prisma.user.update({
            where: { id: userId },
            data: {
                nidFull: String(nidNumber).trim(),
                nidMasked: maskNid(String(nidNumber)),
                verificationStatus: VerificationStatus.PENDING,
            },
        });

        // Response to user intentionally omits behind-the-scenes Gov API details
        sendResponse(res, {
            statusCode: httpStatus.CREATED,
            success: true,
            message: "Verification submitted. Review usually completes within 24–48 hours.",
            data: {
                id: submission.id,
                status: submission.status,
                submittedAt: submission.createdAt,
            },
        });
    }),
);

// Logged-in user checks their own status
router.get(
    "/me",
    auth(Role.USER, Role.ADMIN),
    catchAsync(async (req, res) => {
        const list = await prisma.verificationSubmission.findMany({
            where: { userId: req.user!.userId },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                status: true,
                adminNote: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Your verification status fetched.",
            data: list,
        });
    }),
);

// Admin: view full KYC queue including Gov API status & unmasked NID
router.get(
    "/",
    auth(Role.ADMIN),
    catchAsync(async (_req, res) => {
        const submissions = await prisma.verificationSubmission.findMany({
            orderBy: { createdAt: "desc" },
            include: { user: { select: { id: true, username: true, name: true, strikes: true } } },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "KYC queue loaded.",
            data: submissions,
        });
    }),
);

// Admin: trigger/re-run simulated BD Gov NID check
router.post(
    "/:id/gov-check",
    auth(Role.ADMIN),
    catchAsync(async (req, res) => {
        const updated = await prisma.verificationSubmission.update({
            where: { id: String(req.params.id) },
            data: {
                govApiStatus: GovApiStatus.MATCHED,
                govApiCheckedAt: new Date(),
                govApiRef: `BD-NID-${Math.floor(100000 + Math.random() * 899999)}`,
            },
        });
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "BD Gov API check completed: MATCHED.",
            data: updated,
        });
    }),
);

// Admin: approve or reject KYC
router.patch(
    "/:id/decision",
    auth(Role.ADMIN),
    catchAsync(async (req, res) => {
        const { decision, adminNote } = req.body as {
            decision: "APPROVE" | "REJECT";
            adminNote?: string;
        };
        const sub = await prisma.verificationSubmission.findUnique({
            where: { id: String(req.params.id) },
            include: { user: true },
        });
        if (!sub) throw new AppError(httpStatus.NOT_FOUND, "Verification submission not found.");

        if (decision === "APPROVE" && sub.govApiStatus !== GovApiStatus.MATCHED) {
            throw new AppError(
                httpStatus.BAD_REQUEST,
                "BD Gov NID verification must match before approving.",
            );
        }

        const nextStatus =
            decision === "APPROVE" ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;

        await prisma.verificationSubmission.update({
            where: { id: sub.id },
            data: { status: nextStatus, adminNote: adminNote || null },
        });

        const score = computeReliabilityScore({
            verified: nextStatus === VerificationStatus.VERIFIED,
            successfulSales: sub.user.successfulSales,
            successfulPurchases: sub.user.successfulPurchases,
            disputeCount: sub.user.disputeCount,
            refundCount: sub.user.refundCount,
            avgRating: sub.user.avgRating,
            createdAt: sub.user.createdAt,
            strikes: sub.user.strikes,
        });

        await prisma.user.update({
            where: { id: sub.userId },
            data: {
                verificationStatus: nextStatus,
                verifiedAt: nextStatus === VerificationStatus.VERIFIED ? new Date() : null,
                reliabilityScore: score,
            },
        });

        await prisma.notification.create({
            data: {
                toUserId: sub.userId,
                fromName: "TrustMarket Admin",
                type: NotificationType.SYSTEM,
                title:
                    nextStatus === VerificationStatus.VERIFIED
                        ? "Identity Verified!"
                        : "Verification Needs Update",
                message:
                    nextStatus === VerificationStatus.VERIFIED
                        ? "You can now create and join private Deal Rooms."
                        : adminNote || "Please retake clear live camera images.",
            },
        });

        await prisma.auditLog.create({
            data: {
                actorId: req.user!.userId,
                actorName: req.user!.name,
                action: `${decision}D KYC submission for ${sub.fullName}`,
                target: sub.id,
                category: "verification",
            },
        });

        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: `KYC ${decision === "APPROVE" ? "approved" : "rejected"}.`,
            data: { id: sub.id, status: nextStatus },
        });
    }),
);

export const VerificationRoutes = router;

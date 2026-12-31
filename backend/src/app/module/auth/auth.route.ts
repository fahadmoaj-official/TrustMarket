import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { authLimiter, otpLimiter } from "../../middleware/rateLimit";
import { AuthController } from "./auth.controller";

const router = Router();

router.post("/register", authLimiter, AuthController.register);
router.post("/verify-email", otpLimiter, AuthController.verifyEmail);
router.post("/resend-otp", otpLimiter, AuthController.resendOtp);
router.post("/login", authLimiter, AuthController.login);
router.post("/logout", auth(Role.USER, Role.ADMIN), AuthController.logout);
router.get("/me", auth(Role.USER, Role.ADMIN), AuthController.getMe);
router.post("/refresh-token", authLimiter, AuthController.refreshToken);

export const AuthRoutes = router;

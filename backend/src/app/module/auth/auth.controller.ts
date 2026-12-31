import { Request, Response } from "express";
import httpStatus from "http-status";
import config from "../../config";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AuthService } from "./auth.service";

const cookieOpts = (maxAge: number) => ({
    httpOnly: true,
    secure: config.node_env === "production",
    sameSite: (config.node_env === "production" ? "none" : "lax") as "none" | "lax",
    maxAge,
});

const register = catchAsync(async (req: Request, res: Response) => {
    const result = await AuthService.register(req.body);
    if (result.accessToken && result.refreshToken) {
        res.cookie("accessToken", result.accessToken, cookieOpts(86400000));
        res.cookie("refreshToken", result.refreshToken, cookieOpts(604800000));
    }
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: result.requiresEmailVerification
            ? "Account created! A 6-digit verification code was sent to your email."
            : "Account registered successfully!",
        data: result,
    });
});

const verifyEmail = catchAsync(async (req: Request, res: Response) => {
    const { email, otp } = req.body;
    const result = await AuthService.verifyEmailOtp(email, otp);
    res.cookie("accessToken", result.accessToken, cookieOpts(86400000));
    res.cookie("refreshToken", result.refreshToken, cookieOpts(604800000));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Email verified successfully! Welcome to TrustMarket.",
        data: result,
    });
});

const resendOtp = catchAsync(async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) throw new AppError(httpStatus.BAD_REQUEST, "Email is required.");
    const result = await AuthService.resendEmailOtp(email);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: result.alreadyVerified
            ? "Email is already verified."
            : result.emailSent
                ? "A new 6-digit verification code has been sent."
                : result.emailError || "Could not deliver OTP email from server.",
        data: result,
    });
});

const login = catchAsync(async (req: Request, res: Response) => {
    const result = await AuthService.login(req.body);
    res.cookie("accessToken", result.accessToken, cookieOpts(86400000));
    res.cookie("refreshToken", result.refreshToken, cookieOpts(604800000));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Signed in successfully.",
        data: result,
    });
});

const logout = catchAsync(async (req: Request, res: Response) => {
    if (req.user) await AuthService.logout(req.user.userId);
    res.clearCookie("accessToken", cookieOpts(0));
    res.clearCookie("refreshToken", cookieOpts(0));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Signed out safely.",
        data: null,
    });
});

const getMe = catchAsync(async (req: Request, res: Response) => {
    const user = await AuthService.getMe(req.user!);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Profile loaded.",
        data: user,
    });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) throw new AppError(httpStatus.BAD_REQUEST, "Refresh token is missing.");
    const tokens = await AuthService.refreshToken(token);
    res.cookie("accessToken", tokens.accessToken, cookieOpts(86400000));
    res.cookie("refreshToken", tokens.refreshToken, cookieOpts(604800000));
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Tokens refreshed.",
        data: tokens,
    });
});

export const AuthController = {
    register,
    verifyEmail,
    resendOtp,
    login,
    logout,
    getMe,
    refreshToken,
};

import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../generated/prisma/client";
import config from "../config";
import { AppError } from "../utils/AppError";

export const globalErrorHandler = (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    err: any,
    _req: Request,
    res: Response,
    _next: NextFunction,
) => {
    if (config.node_env === "development") {
        console.error("[TrustMarket API Error]", err);
    }

    let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
    let errorMessage = err?.message || "Internal Server Error";
    const errorName = err?.name || "Error";

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        errorMessage = err.message;
    } else if (err instanceof Prisma.PrismaClientValidationError) {
        statusCode = httpStatus.BAD_REQUEST;
        errorMessage = "Invalid field types or missing required fields.";
    } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            statusCode = httpStatus.CONFLICT;
            errorMessage = "A record with this unique value already exists.";
        } else if (err.code === "P2003") {
            statusCode = httpStatus.BAD_REQUEST;
            errorMessage = "Invalid reference ID (foreign key constraint failed).";
        } else if (err.code === "P2025") {
            statusCode = httpStatus.NOT_FOUND;
            errorMessage = "Requested record was not found.";
        }
    } else if (err instanceof Prisma.PrismaClientInitializationError) {
        statusCode = httpStatus.SERVICE_UNAVAILABLE;
        errorMessage = "Database connection failed. Please check DATABASE_URL.";
    }

    res.status(statusCode).json({
        success: false,
        statusCode,
        name: config.node_env === "development" ? errorName : "Error",
        message: errorMessage,
        stack: config.node_env === "development" ? err?.stack : undefined,
    });
};

import {ApiError} from "../types/api.error";
import {NextFunction, Request, Response} from "express";

/**
 * Global error handler middleware.
 * Handles ApiError instances with custom status codes, otherwise returns 500.
 */
export const apiErrorHandler = (
    err: ApiError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (err instanceof ApiError) {
        res.status(err.statusCode).json({
            status: err.name || "error", 
            message: err.message,
        });
        return;
    }
    res.status(500).json({
        status: "error", 
        message: "Internal Server Error, see server logs in console",
    });
};


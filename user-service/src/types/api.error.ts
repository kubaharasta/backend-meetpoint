/**
 * Custom error class for API errors with HTTP status codes.
 * Used by error middleware to return appropriate HTTP responses.
 */
export class ApiError extends Error {
    public statusCode: number;

    constructor(name: string, message: string, statusCode: number) {
        super(message);
        this.name = name;
        this.statusCode = statusCode;
        Error.captureStackTrace(this, this.constructor);
    }
}



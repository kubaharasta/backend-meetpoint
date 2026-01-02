export class ApiError extends Error {
    statusCode: number;
    name: string;

    constructor(message: string, statusCode: number = 500, name: string = "ApiError") {
        super(message);
        this.statusCode = statusCode;
        this.name = name;
        Error.captureStackTrace(this, this.constructor);
    }
}


import "reflect-metadata";
import {plainToInstance} from "class-transformer";
import {validate} from "class-validator";
import {ApiError} from "../types/api.error";
import {Request} from "express";

/**
 * Validates data against a DTO class using class-validator decorators.
 * Throws ApiError with 400 status if validation fails.
 */
async function validateData<T>(data: any, type: new () => T): Promise<T> {
    const instance = plainToInstance(type, data);
    const errors = await validate(instance as object);

    if (errors.length > 0) {
        const errorMessage = errors
            .map((error) => Object.values(error.constraints!))
            .flat()
            .join(", ");
        throw new ApiError("bad input", errorMessage, 400);
    }

    return instance;
}

/**
 * Transforms data to response DTO using class-transformer.
 * Uses excludeExtraneousValues to only include properties marked with @Expose().
 * No validation is performed (data is already validated from database).
 */
export async function transformResponse<T>(
    data: any, 
    type: new () => T
): Promise<T | T[]> {
    if (Array.isArray(data)) {
        return Promise.all(data.map(item => 
            plainToInstance(type, item, { excludeExtraneousValues: true })
        ));
    }
    return plainToInstance(type, data, { excludeExtraneousValues: true });
}

export async function validateParams<T>(req: Request, type: new () => T): Promise<T> {
    return (await validateData(req.params, type)) as T;
}

export async function validateQuery<T>(req: Request, type: new () => T): Promise<T> {
    return (await validateData(req.query, type)) as T;
}

export async function validateBody<T>(req: Request, type: new () => T): Promise<T> {
    return (await validateData(req.body, type)) as T;
}

import { Expose, Transform } from 'class-transformer';
import { IsString, IsOptional, IsDateString } from 'class-validator';

/**
 * DTO for user response.
 * Transforms MongoDB ObjectIds to strings and Date objects to ISO strings.
 * Exposes only safe user information (no sensitive data).
 */
export class UserResponseDto {
    /**
     * Transforms MongoDB _id (ObjectId) to id (string) for API responses.
     */
    @Transform(({ obj }) => {
        const idValue = obj._id || obj.id;
        if (!idValue) return undefined;
        if (idValue.toString && typeof idValue.toString === 'function') {
            return idValue.toString();
        }
        return String(idValue);
    }, { toClassOnly: true })
    @Expose()
    @IsString()
    id!: string;

    @Expose()
    @IsString()
    keycloakId: string;

    @Expose()
    @IsOptional()
    @IsString()
    email?: string;

    @Expose()
    @IsOptional()
    @IsString()
    username?: string;

    @Expose()
    @IsOptional()
    @IsString()
    firstName?: string;

    @Expose()
    @IsOptional()
    @IsString()
    lastName?: string;

    @Expose()
    @IsOptional()
    @IsString()
    name?: string;

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => obj.createdAt ? new Date(obj.createdAt).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    createdAt?: string;

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => obj.updatedAt ? new Date(obj.updatedAt).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    updatedAt?: string;
}


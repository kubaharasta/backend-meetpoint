import { IsBoolean, IsObject, IsString, IsOptional } from 'class-validator';
import { Expose } from 'class-transformer';

/**
 * DTO for token validation response.
 * Contains validation result, user info (if valid), or error message (if invalid).
 */
export class TokenResponseDto {
    @Expose()
    @IsBoolean()
    valid!: boolean;

    @Expose()
    @IsOptional()
    @IsObject()
    user?: {
        id: string;
        email?: string;
        username?: string;
        name?: string;
        roles: string[];
    };

    @Expose()
    @IsOptional()
    @IsString()
    error?: string;
}


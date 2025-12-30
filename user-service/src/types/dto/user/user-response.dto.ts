import { Expose } from 'class-transformer';

/**
 * DTO for user response.
 * Exposes only safe user information (no sensitive data).
 */
export class UserResponseDto {
    @Expose()
    id: string;

    @Expose()
    keycloakId: string;

    @Expose()
    email?: string;

    @Expose()
    username?: string;

    @Expose()
    firstName?: string;

    @Expose()
    lastName?: string;

    @Expose()
    name?: string;

    @Expose()
    createdAt?: Date;

    @Expose()
    updatedAt?: Date;
}


import { IsNotEmpty, IsString } from 'class-validator';

/**
 * DTO for token validation request (POST /auth/validate).
 * Contains the JWT token to be validated.
 */
export class ValidateTokenDto {
    @IsNotEmpty()
    @IsString()
    token: string;
}



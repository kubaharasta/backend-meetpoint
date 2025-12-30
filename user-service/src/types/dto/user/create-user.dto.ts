import {
    IsNotEmpty,
    IsString,
    IsOptional,
    IsEmail,
} from 'class-validator';

/**
 * DTO for creating a new user.
 * keycloakId is required and must match the Keycloak user UUID.
 */
export class CreateUserDto {
    @IsNotEmpty()
    @IsString()
    keycloakId: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    firstName?: string;

    @IsOptional()
    @IsString()
    lastName?: string;

    @IsOptional()
    @IsString()
    name?: string;
}


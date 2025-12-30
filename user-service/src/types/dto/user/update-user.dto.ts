import {
    IsOptional,
    IsString,
    IsEmail,
} from 'class-validator';

/**
 * DTO for updating user information.
 * All fields are optional - only provided fields will be updated.
 */
export class UpdateUserDto {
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


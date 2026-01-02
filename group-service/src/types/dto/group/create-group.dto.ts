import {
    IsNotEmpty,
    Length,
    IsArray,
    IsMongoId,
    IsOptional,
    IsString,
} from 'class-validator';

/**
 * DTO for creating a new group (POST /groups).
 * Validates required fields and member IDs.
 * creatorId is extracted from the authenticated JWT token, not from request body.
 */
export class CreateGroupDto {
    @IsNotEmpty()
    @Length(3, 100)
    name: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsOptional()
    @IsString()
    creatorId?: string; // Set by controller from JWT token

    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    members?: string[];
}


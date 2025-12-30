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
 */
export class CreateGroupDto {
    @IsNotEmpty()
    @Length(3, 100)
    name: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsNotEmpty()
    @IsString()
    creatorId: string;

    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    members?: string[];
}


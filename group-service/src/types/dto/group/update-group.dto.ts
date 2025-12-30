import {
    Length,
    IsOptional,
    IsArray,
    IsMongoId,
    IsString,
} from 'class-validator';

/**
 * DTO for updating an existing group (PUT /groups/:id).
 * All fields are optional - only provided fields will be updated.
 */
export class UpdateGroupDto {    
    @IsOptional()
    @Length(3, 100)
    name?: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    members?: string[];

    @IsOptional()
    @IsString()
    creatorId?: string;
}


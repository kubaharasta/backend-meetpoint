import {
    IsNotEmpty,
    Length,
    IsDateString,
    IsArray,
    ArrayMinSize,
    IsMongoId,
    IsOptional,
    IsString,
} from 'class-validator';

/**
 * DTO for updating an existing event (PUT /events/:id).
 * All fields are optional - only provided fields will be updated.
 */
export class UpdateEventDto {    
    @IsOptional()
    @IsNotEmpty() 
    @Length(3, 100)
    title?: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsOptional()
    @IsDateString()
    deadline?: string;

    @IsOptional()
    @IsArray()
    @ArrayMinSize(1) 
    @IsDateString({}, { each: true })
    dates?: string[];

    @IsOptional()
    @IsMongoId()
    groupId?: string;

    @IsOptional()
    @IsString()
    creatorId?: string;
}
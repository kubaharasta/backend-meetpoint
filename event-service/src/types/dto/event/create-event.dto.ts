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
 * DTO for creating a new event (POST /events).
 * Validates required fields and date formats.
 */
export class CreateEventDto {
    @IsNotEmpty()
    @Length(3, 100)
    title: string;

    @IsNotEmpty()
    @IsString()
    creatorId: string;

    @IsNotEmpty()
    @IsMongoId()
    groupId: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsDateString()
    @IsOptional()
    deadline?: string;

    @IsArray()
    @ArrayMinSize(1)
    @IsDateString({}, { each: true })
    dates: string[];
    
}
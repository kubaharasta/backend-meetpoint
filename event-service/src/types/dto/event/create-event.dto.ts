import {
    IsNotEmpty,
    Length,
    IsDateString,
    IsArray,
    ArrayMinSize,
    IsMongoId,
    IsOptional,
} from 'class-validator';

// dto for POST /events
export class CreateEventDto {
    @IsNotEmpty()
    @Length(3, 100)
    title: string;

    @IsNotEmpty()
    @IsMongoId()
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
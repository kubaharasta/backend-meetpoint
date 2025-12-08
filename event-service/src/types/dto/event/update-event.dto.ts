import {
    IsNotEmpty,
    Length,
    IsDateString,
    IsArray,
    ArrayMinSize,
    IsOptional,
    IsMongoId,
} from 'class-validator';

// dto for PUT /events/:id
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
}
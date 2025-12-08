import {
    Length,
    IsOptional,
    IsArray,
    IsMongoId,
} from 'class-validator';

// dto for PUT /groups/:id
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
}


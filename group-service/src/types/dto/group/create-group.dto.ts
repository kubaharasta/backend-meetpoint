import {
    IsNotEmpty,
    Length,
    IsArray,
    IsMongoId,
    IsOptional,
} from 'class-validator';

// dto for POST /groups
export class CreateGroupDto {
    @IsNotEmpty()
    @Length(3, 100)
    name: string;

    @IsOptional()
    @Length(0, 1000)
    description?: string;

    @IsNotEmpty()
    @IsMongoId()
    creatorId: string;

    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true })
    members?: string[];
}


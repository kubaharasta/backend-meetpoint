import {IsNotEmpty, IsString, IsOptional, Length} from "class-validator";

export class CreateMessageDto {
    @IsNotEmpty({message: "Content is required"})
    @IsString()
    @Length(1, 2000, {message: "Content must be between 1 and 2000 characters"})
    content: string;

    @IsNotEmpty({message: "UserId is required"})
    @IsString()
    userId: string;

    @IsOptional()
    @IsString()
    userName?: string;

    @IsOptional()
    @IsString()
    groupId?: string;

    @IsOptional()
    @IsString()
    eventId?: string;
}


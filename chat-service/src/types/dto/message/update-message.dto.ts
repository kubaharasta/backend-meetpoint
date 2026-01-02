import {IsNotEmpty, IsString, Length} from "class-validator";

export class UpdateMessageDto {
    @IsNotEmpty({message: "Content is required"})
    @IsString()
    @Length(1, 2000, {message: "Content must be between 1 and 2000 characters"})
    content: string;
}


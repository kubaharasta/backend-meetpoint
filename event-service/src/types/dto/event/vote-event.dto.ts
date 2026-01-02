import {
    IsNotEmpty,
    IsNumber,
} from 'class-validator';

/**
 * DTO for voting on an event option (POST /events/:id/vote).
 * User ID is extracted from the authenticated JWT token, not from request body.
 */
export class VoteEventDto {
    @IsNotEmpty()
    @IsNumber()
    optionIndex: number;
}


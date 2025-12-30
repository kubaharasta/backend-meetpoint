import { IsMongoId } from 'class-validator';

/**
 * Base DTO for ID parameter validation.
 */
export class IdParam {
    @IsMongoId()
    id: string;
}


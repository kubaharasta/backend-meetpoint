import { 
    IsDateString,
    IsArray,
    IsString,
    IsOptional 
} from 'class-validator';
import { 
    Expose,
    Transform,
} from 'class-transformer';

/**
 * Response DTO for group endpoints.
 * Transforms MongoDB ObjectIds to strings and Date objects to ISO strings.
 */
export class GroupResponseDto {
    /**
     * Transforms MongoDB _id (ObjectId) to id (string) for API responses.
     */
    @Transform(({ obj }) => {
        const idValue = obj._id || obj.id;
        if (!idValue) return undefined;
        if (idValue.toString && typeof idValue.toString === 'function') {
            return idValue.toString();
        }
        return String(idValue);
    }, { toClassOnly: true })
    @Expose()
    @IsString()
    id!: string;

    @Expose()
    @Transform(({ obj }) => obj.createdAt ? new Date(obj.createdAt).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    createdAt: string;

    @Expose()
    @Transform(({ obj }) => obj.updatedAt ? new Date(obj.updatedAt).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    updatedAt: string;

    @Expose()
    @IsString()
    name: string;

    @Expose()
    @IsOptional()
    @IsString()
    description?: string;

    @Expose()
    @Transform(({ obj }) => obj.creatorId?.toString(), { toClassOnly: true })
    @IsString()
    creatorId: string;

    @Expose()
    @Transform(({ obj }) => obj.members?.map((member: any) => member.toString()), { toClassOnly: true })
    @IsArray()
    @IsString({ each: true })
    members: string[];
}


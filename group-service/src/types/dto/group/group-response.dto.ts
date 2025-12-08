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

// dto for GET /groups/:id

export class GroupResponseDto {
    // map MongoDB _id -> id string
    @Transform(({ obj }) => {
        // Transform _id (ObjectId) to id (string)
        const idValue = obj._id || obj.id;
        if (!idValue) return undefined;
        // Handle ObjectId
        if (idValue.toString && typeof idValue.toString === 'function') {
            return idValue.toString();
        }
        // Handle string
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


import { 
    IsDateString,
    IsArray,
    IsString,
    IsOptional 
} from 'class-validator';
import { 
    Expose,
    Transform,
    Type
} from 'class-transformer';

/**
 * Response DTOs for event endpoints.
 * Transforms MongoDB ObjectIds to strings and Date objects to ISO strings.
 */
export class VoteResponseDto {
    @Expose()
    @Transform(({ obj }) => obj.userId?.toString(), { toClassOnly: true })
    @IsString()
    userId: string; 

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => obj.votedAt ? new Date(obj.votedAt).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    votedAt?: string;
}
export class OptionResponseDto {
    @Expose()
    @Transform(({ obj }) => obj.date ? new Date(obj.date).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    date: string;

    @Expose()
    @IsArray()
    @Type(() => VoteResponseDto)
    votes: VoteResponseDto[];
}
export class VotingClosedResponseDto {
    @Expose()
    @Transform(({ obj }) => obj.closedBy ? obj.closedBy.toString() : undefined, { toClassOnly: true })
    @IsOptional()
    @IsString()
    closedBy?: string;

    @Expose()
    @Transform(({ obj }) => obj.closedAt ? new Date(obj.closedAt).toISOString() : undefined, { toClassOnly: true })
    @IsOptional()
    @IsDateString()
    closedAt?: string;

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => Boolean(obj.isClosed), { toClassOnly: true })
    isClosed?: boolean;
}

export class EventResponseDto {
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
    title: string;

    @Expose()
    @IsOptional()
    @IsString()
    description?: string;

    @Expose()
    @Transform(({ obj }) => obj.creatorId?.toString(), { toClassOnly: true })
    @IsString()
    creatorId: string;

    @Expose()
    @Transform(({ obj }) => obj.groupId?.toString(), { toClassOnly: true })
    @IsString()
    groupId: string;

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => obj.deadline ? new Date(obj.deadline).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    deadline?: string;

    @Expose()
    @IsOptional()
    @Transform(({ obj }) => obj.finalDate ? new Date(obj.finalDate).toISOString() : undefined, { toClassOnly: true })
    @IsDateString()
    finalDate?: string;

    @Expose()
    @IsOptional()
    @Type(() => VotingClosedResponseDto)
    votingClosed?: VotingClosedResponseDto;

    @Expose()
    @IsArray()
    @Type(() => OptionResponseDto)
    options: OptionResponseDto[];
}
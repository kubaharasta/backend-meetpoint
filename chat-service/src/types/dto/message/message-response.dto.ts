import {Expose, Exclude} from "class-transformer";

@Exclude()
export class MessageResponseDto {
    @Expose()
    id: string;

    @Expose()
    content: string;

    @Expose()
    userId: string;

    @Expose()
    userName?: string;

    @Expose()
    groupId?: string;

    @Expose()
    eventId?: string;

    @Expose()
    createdAt: Date;

    @Expose()
    updatedAt?: Date;

    @Expose()
    deletedAt?: Date;
}


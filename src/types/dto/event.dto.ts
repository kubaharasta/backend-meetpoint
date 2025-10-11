import {IsNotEmpty, Length} from 'class-validator';

export class EventDto {
    @IsNotEmpty()
    @Length(3, 100)
    title: string;

    @Length(0, 100)
    description: string;

    dates: Date[];
    deadline: Date;


}

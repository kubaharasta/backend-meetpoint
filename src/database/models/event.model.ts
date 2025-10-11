import {ObjectId} from "mongodb";

export default class Event {
    public _id?: ObjectId;

    constructor(public title: string,
                public description: string,
                public dates: Date[],
                public deadline: Date) {
    }
}
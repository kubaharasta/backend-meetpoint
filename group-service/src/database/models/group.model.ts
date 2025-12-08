import { ObjectId } from "mongodb";

export class GroupModel{
    constructor(
        public _id: ObjectId,
        public creatorId: ObjectId,
        public name: string,
        public description?: string,
        public members: ObjectId[] = [],
        public createdAt: Date = new Date(),
        public updatedAt: Date = new Date(),
    ){}
    
}
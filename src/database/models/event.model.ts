import {ObjectId} from "mongodb";

export default class EventModel{
    constructor(
        public title: string,
        public description?: string,
        // accept both string (from DTO) or ObjectId (from DB)
        public creatorId?: ObjectId | string,
        public groupId?: ObjectId | string,
        public deadline?: Date,
        public finalDate?: Date,
        public votingClosed?: {
            isClosed?: boolean,
            closedBy?: ObjectId | string,
            closedAt?: Date,
        },
        public options: {
            date: Date,
            votes: {
                userId: ObjectId | string,
                votedAt: Date,
            }[]
        }[] = [],
    ){}
}


/* // mongoose schema version
const mongoose = require('mongoose');
const { Schema } = mongoose;

// vote schema
const voteSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    votedAt: {
        type: Date,
        default: Date.now
    }
}, { _id: false });

// option schema
const optionSchema = new Schema({
    date: {
        type: Date,
        required: true
    },
    votes: [voteSchema]
}, { _id: false });

// event schema
const eventSchema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    creatorId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    groupId: {
        type: Schema.Types.ObjectId,
        ref: 'Group',
        required: true
    },
    deadline: {
        type: Date
    },
    finalDate: {
        type: Date
    },
    votingClosed: {
        isClosed: { type: Boolean, default: false },
        closedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        closedAt: { type: Date }
    },
    options: [optionSchema]
}, {
    timestamps: true // createdAt & updatedAt
});

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
*/
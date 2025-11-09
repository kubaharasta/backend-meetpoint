import { ObjectId } from "mongodb";

export interface Vote {
    userId: ObjectId;
    votedAt?: Date;
}

export interface Option {
    date: Date;
    votes: Vote[];
}

export interface VotingClosed {
    isClosed?: boolean;
    closedBy?: ObjectId;
    closedAt?: Date;
}

export interface EventModel {
    _id?: ObjectId;
    title: string;
    description?: string;
    creatorId: ObjectId;
    groupId: ObjectId;
    deadline?: Date;
    finalDate?: Date;
    votingClosed?: VotingClosed;
    options: Option[];
    createdAt?: Date;
    updatedAt?: Date;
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
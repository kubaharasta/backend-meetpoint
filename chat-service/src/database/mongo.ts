import {Config} from "../../config";
import * as mongodb from "mongodb";

/**
 * MongoDB connection manager.
 * Handles connection initialization, reconnection, and cleanup.
 */
const mongo = {
    client: null as mongodb.MongoClient | null, 
    db: null as mongodb.Db | null,

    init() {
        if (!Config.mongo.url) {
            throw new Error("Mongo URL is not defined");
        }
        this.client = new mongodb.MongoClient(Config.mongo.url);
        this.db = this.client.db(Config.mongo.dbName);
    },

    /**
     * Establishes connection to MongoDB.
     * Checks if already connected and alive, reconnects if needed.
     */
    async connect() {
        if (this.client) {
            try {
                await this.client.db().admin().ping();
                this.db = this.client.db(Config.mongo.dbName);
                console.log("Already connected to Mongo.");
                return;
            } catch (error) {
                console.log("Connection lost, reconnecting...");
            }
        }

        console.log("Connecting to Mongo...");

        if (!this.client) {
            this.init();
        }

        if (this.client && Config.mongo.dbName) {
            this.db = this.client.db(Config.mongo.dbName);
        }

        await this.client!.connect();
        console.log("Connected to Mongo.");
    },

    async disconnect() {
        if (this.client) {
            await this.client.close();
        }
    },
};

export default mongo;


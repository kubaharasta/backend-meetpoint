import {Config} from "../../config";
import * as mongodb from "mongodb";

const mongo = {
    client: null as mongodb.MongoClient | null, db: null as mongodb.Db | null,

    init() {
        if (!Config.mongo.url) {
            throw new Error("Mongo URL is not defined");
        }
        this.client = new mongodb.MongoClient(Config.mongo.url);
        this.db = this.client.db(Config.mongo.dbName);
    },

    async connect() {
        // Check if already connected
        if (this.client) {
            try {
                // Ping to check if connection is alive
                await this.client.db().admin().ping();
                console.log("Already connected to Mongo.");
                return;
            } catch (error) {
                // Connection is dead, will reconnect below
                console.log("Connection lost, reconnecting...");
            }
        }

        console.log("Connecting to Mongo...");

        if (!this.client) {
            this.init();
        }

        // The assertion !this.client is for type safety after init()
        await this.client!.connect();

        console.log("Connected to Mongo.");
    },

    async disconnect() {
        if (this.client) {
            await this.client.close();
        }
    },
};

mongo.init();

export default mongo;

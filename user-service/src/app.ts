import "reflect-metadata";
import {server} from "./api/server";
import { Config } from "../config";
import mongo from "./database/mongo";

const port = Config.port;

/**
 * Initializes the application and starts the server.
 * Connects to MongoDB before starting the HTTP server.
 */
async function init() {
    try {
        await mongo.connect();
        server.listen(port, () => {
            console.log(`Listening on port ${port}...`);
        });
    } catch (error) {
        console.error("Failed to initialize application:", error);
        process.exit(1);
    }
}

init();



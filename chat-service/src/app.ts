import "reflect-metadata";
import {server} from "./api/server";
import mongo from "./database/mongo";
import { Config } from "../config";
import { createServer } from "http";
import { socketServer} from "./socket/socket.server";

const port = Config.port;

/**
 * Initializes the application: connects to MongoDB, creates HTTP server, and starts Socket.io.
 */
async function init() {
    mongo.init();
    await mongo.connect();

    const httpServer = createServer(server);
    socketServer.init(httpServer);

    httpServer.listen(port, () => {
        console.log(`Listening on port ${port}...`);
    });
}

init();


import "reflect-metadata";
import {server} from "./api/server";
import { Config } from "../config";

const port = Config.port;

/**
 * Initializes the application and starts the server.
 */
async function init() {
    server.listen(port, () => {
        console.log(`Listening on port ${port}...`);
    });
}

init();



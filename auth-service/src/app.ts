import "reflect-metadata";
import {server} from "./api/server";
import mongo from "./database/mongo";

import { Config } from "../config";

const port = Config.port;

async function init() {
    await mongo.connect();

    server.listen(port, () => {
        console.log(`Listening on port ${port}...`);
    });
}

init();



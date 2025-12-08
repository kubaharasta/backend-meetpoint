import "reflect-metadata";
import {server} from "./api/server";
import mongo from "./database/mongo";

import { Config } from "../config";
import { MeetPointSeeder } from "./database/seeder";

const port = Config.port;

async function init() {
    await mongo.connect();

    // Seed database if env var is set
    if (process.env.SEED_ON_START === "true") {
      console.log("[seeder] starting seed...");
      const seeder = new MeetPointSeeder();
      await seeder.clearCollections();
      await seeder.seedGroups();
      console.log("[seeder] seed completed");
    }

    server.listen(port, () => {
        console.log(`Listening on port ${port}...`);
    });
}

init();

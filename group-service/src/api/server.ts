import {homepageController} from "./controllers/homepage/homepage.controller";
import {GroupController} from "./controllers/group/group.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import express = require("express");
import setupSwagger from "../utils/swagger";

export const server = express();

// Middleware to parse JSON and URL-encoded data
server.use(express.json());
server.use(express.urlencoded({extended: true}));

// Homepage
server.get("/", homepageController.homepage);

// Groups
const groupController = new GroupController();
server.get("/groups", groupController.getAll);
server.get("/groups/:id", groupController.getById);
server.post("/groups", groupController.create);
server.put("/groups/:id", groupController.update);
server.delete("/groups/:id", groupController.delete);

// Status
server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

// Middleware: Error handling
server.use(apiErrorHandler);

server.use((_req, res) => res.status(404).json({ message: "Not Found" }));
import {homepageController} from "./controllers/homepage/homepage.controller";
import {MessageController} from "./controllers/message/message.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import {authenticate} from "../middleware/auth.middleware";
import { Config } from "../../config";
import express = require("express");
import setupSwagger from "../utils/swagger";

export const server = express();

server.use((req, res, next) => {
    const origin = Config.cors.origin;
    if (origin === '*') {
        res.header('Access-Control-Allow-Origin', '*');
    } else {
        const allowedOrigins = origin.split(',');
        const requestOrigin = req.headers.origin;
        if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
            res.header('Access-Control-Allow-Origin', requestOrigin);
        }
    }
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

server.use(express.json());
server.use(express.urlencoded({extended: true}));

server.get("/", homepageController.homepage);

const messageController = new MessageController();
server.get("/messages/group/:id", messageController.getByGroupId);
server.get("/messages/event/:id", messageController.getByEventId);
server.get("/messages/:id", messageController.getById);
server.put("/messages/:id", authenticate, messageController.update);
server.delete("/messages/:id", authenticate, messageController.delete);

server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

server.use(apiErrorHandler);
server.use((_req, res) => res.status(404).json({ message: "Not Found" }));


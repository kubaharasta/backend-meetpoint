import {homepageController} from "./controllers/homepage/homepage.controller";
import {MessageController} from "./controllers/message/message.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import express = require("express");
import cors = require('cors');
import { oAuthModel} from "../middleware/auth.middleware";
import setupSwagger from "../utils/swagger";

const ExpresOAuthServer = require('@node-oauth/express-oauth-server');

export const server = express();

// CORS configuration
const corsOrigin = process.env.CORS_ORIGIN || '*';
const corsOptions = {
    origin: corsOrigin.includes(',') ? corsOrigin.split(',').map(o => o.trim()) : corsOrigin,
    credentials: true
};
server.use(cors(corsOptions));
console.log('Allowed CORS for', corsOrigin);

// OAuth2 server for JWT token validation
const auth = new ExpresOAuthServer({ model: oAuthModel });

// Request body parsing
server.use(express.json());
server.use(express.urlencoded({extended: true}));

// Routes
server.get("/", homepageController.homepage);

const messageController = new MessageController();
server.get("/messages/group/:id", messageController.getByGroupId);
server.get("/messages/event/:id", messageController.getByEventId);
server.get("/messages/:id", messageController.getById);
server.put("/messages/:id", messageController.update);
server.delete("/messages/:id", messageController.delete);

server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

// Error handling middleware
server.use(apiErrorHandler);
server.use((_req, res) => res.status(404).json({ message: "Not Found" }));


import {homepageController} from "./controllers/homepage/homepage.controller";
import {GroupController} from "./controllers/group/group.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import express = require("express");
import cors = require('cors');
import { oAuthModel} from "../middleware/auth.middleware";
import setupSwagger from "../utils/swagger";

const ExpresOAuthServer = require('@node-oauth/express-oauth-server');

export const server = express();

// Allow CORS for process.env.CORS_ORIGIN
const corsOrigin = process.env.CORS_ORIGIN || '*';
const corsOptions = {
    origin: corsOrigin.includes(',') ? corsOrigin.split(',').map(o => o.trim()) : corsOrigin,
    credentials: true
};
server.use(cors(corsOptions));
console.log('Allowed CORS for', corsOrigin);

// Security
const auth = new ExpresOAuthServer({ model: oAuthModel });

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
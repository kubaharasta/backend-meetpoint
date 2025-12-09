import {homepageController} from "./controllers/homepage/homepage.controller";
import {AuthController} from "./controllers/auth/auth.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import {authenticate} from "../middleware/auth.middleware";
import { Config } from "../../config";
import express = require("express");
import setupSwagger from "../utils/swagger";

export const server = express();

// CORS middleware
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

// Middleware to parse JSON and URL-encoded data
server.use(express.json());
server.use(express.urlencoded({extended: true}));

// Homepage
server.get("/", homepageController.homepage);

// Auth endpoints
const authController = new AuthController();
server.post("/auth/validate", authController.validateToken);
server.get("/auth/me", authenticate, authController.getCurrentUser);

// Status
server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

// Middleware: Error handling
server.use(apiErrorHandler);

server.use((_req, res) => res.status(404).json({ message: "Not Found" }));



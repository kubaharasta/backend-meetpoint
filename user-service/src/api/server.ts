import {homepageController} from "./controllers/homepage/homepage.controller";
import {UserController} from "./controllers/user/user.controller";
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

const userController = new UserController();
server.get("/auth/me", authenticate, userController.getCurrentUser);
server.get("/users", authenticate, userController.getAll);
server.get("/users/:id", authenticate, userController.getById);
server.get("/users/keycloak/:keycloakId", authenticate, userController.getByKeycloakId);
server.post("/users", authenticate, userController.create);
server.post("/users/sync", authenticate, userController.syncCurrentUser);
server.put("/users/:id", authenticate, userController.update);
server.delete("/users/:id", authenticate, userController.delete);

server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

server.use(apiErrorHandler);
server.use((_req, res) => res.status(404).json({ message: "Not Found" }));



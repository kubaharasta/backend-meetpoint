import {homepageController} from "./controllers/homepage/homepage.controller";
import {EventController} from "./controllers/event/event.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import express = require("express");
import setupSwagger from "../utils/swagger";

export const server = express();

// Middleware to parse JSON and URL-encoded data
server.use(express.json());
server.use(express.urlencoded({extended: true}));

// Homepage
server.get("/", homepageController.homepage);

// Events
const eventController = new EventController();
server.get("/events", eventController.getAll);
server.get("/events/:id", eventController.getById);
server.post("/events", eventController.create);
server.put("/events/:id", eventController.update);
server.delete("/events/:id", eventController.delete);

// Status
server.get("/status", (_req, res) => res.status(200).json({status: "OK"}));

setupSwagger(server);

// Middleware: Error handling
server.use(apiErrorHandler);

server.use((_req, res) => res.status(404).json({ message: "Not Found" }));
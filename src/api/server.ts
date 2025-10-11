import {homepageController} from "./controllers/homepage/homepage.controller";
import {EventController} from "./controllers/event/event.controller";
import {apiErrorHandler} from "../middleware/error.middleware";
import express = require("express");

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

// Middleware: Error handling
server.use(apiErrorHandler);
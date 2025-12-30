import type { Express } from "express";
import swaggerJSDoc from "swagger-jsdoc";
import * as swaggerUi from "swagger-ui-express";
import * as path from "path";
import * as fs from "fs";
import yaml from "js-yaml";

/**
 * Sets up Swagger UI for API documentation.
 * Loads OpenAPI spec from JSDoc comments and/or YAML file, merges them, and serves at /api-docs.
 */
export default function setupSwagger(app: Express): void {
    const jsdocOptions: swaggerJSDoc.Options = {
        definition: {
            openapi: "3.0.0",
        },
        apis: [path.join(process.cwd(), "src", "**", "*.{ts,js}")],
    };

    const jsdocSpecs = swaggerJSDoc(jsdocOptions);

    // Load YAML file from src/docs/swagger.yaml
    const yamlPath = path.join(process.cwd(), "src", "docs", "swagger.yaml");
    let specs: any = jsdocSpecs;
    
    if (fs.existsSync(yamlPath)) {
        try {
            const fileSpec = yaml.load(fs.readFileSync(yamlPath, "utf8")) as any;
            specs = {
                ...jsdocSpecs,
                ...fileSpec,
                paths: { ...(jsdocSpecs.paths || {}), ...(fileSpec.paths || {}) },
                components: { ...(jsdocSpecs.components || {}), ...(fileSpec.components || {}) },
            };
            console.log(`✅ Loaded Swagger YAML from: ${yamlPath}`);
        } catch (err) {
            console.error("Failed to parse swagger.yaml:", err);
        }
    } else {
        console.warn("⚠️  Swagger YAML file not found, using fallback");
    }

    // Fallback minimal spec if nothing found
    if (!specs.paths || Object.keys(specs.paths).length === 0) {
        specs.paths = {
            "/status": {
                get: {
                    tags: ["Health"],
                    summary: "Health check",
                    responses: { "200": { description: "OK" } }
                }
            }
        };
    }

    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));
    app.get("/api-docs.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.send(specs);
    });
}


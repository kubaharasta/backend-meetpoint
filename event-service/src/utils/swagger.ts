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
    let specs: any = null;
    
    if (fs.existsSync(yamlPath)) {
        try {
            const yamlContent = fs.readFileSync(yamlPath, "utf8");
            const fileSpec = yaml.load(yamlContent) as any;
            // Use YAML spec directly - it contains all the API documentation
            specs = fileSpec;
            const pathKeys = Object.keys(fileSpec.paths || {});
            console.log(`✅ Loaded Swagger YAML from: ${yamlPath}`);
            console.log(`   Found ${pathKeys.length} paths: ${pathKeys.join(", ")}`);
        } catch (err: any) {
            console.error("Failed to parse swagger.yaml:", err.message);
            console.error("Error details:", err);
            specs = jsdocSpecs;
        }
    } else {
        console.warn(`⚠️  Swagger YAML file not found at: ${yamlPath}, using JSDoc only`);
        specs = jsdocSpecs;
    }

    // Fallback minimal spec if nothing found
    if (!specs || !specs.paths || Object.keys(specs.paths).length === 0) {
        specs = {
            openapi: "3.0.0",
            info: {
                title: "MeetPoint API",
                version: "1.0.0"
            },
            paths: {
                "/status": {
                    get: {
                        tags: ["Health"],
                        summary: "Health check",
                        responses: { "200": { description: "OK" } }
                    }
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


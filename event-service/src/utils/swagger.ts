import type { Express } from "express";
import swaggerJSDoc from "swagger-jsdoc";
import * as swaggerUi from "swagger-ui-express";
import * as path from "path";
import * as fs from "fs";
import yaml from "js-yaml";

export default function setupSwagger(app: Express): void {
    const jsdocOptions: swaggerJSDoc.Options = {
        definition: {
            openapi: "3.0.0",
        },
        apis: [path.join(process.cwd(), "src", "**", "*.{ts,js}")],
    };

    const jsdocSpecs = swaggerJSDoc(jsdocOptions);

    // load explicit YAML file if present and merge
    // Try multiple possible locations (works from root and from service directories)
    const possibleYamlPaths = [
        path.join(__dirname, "swagger.yaml"),  // Same directory as swagger.ts (root) - preferred
        path.join(process.cwd(), "swagger.yaml"),  // Root level
        path.join(process.cwd(), "src", "docs", "swagger.yaml"),  // Service level
    ];
    
    let specs: any = jsdocSpecs;
    let yamlFile: string | null = null;
    
    for (const yamlPath of possibleYamlPaths) {
        if (fs.existsSync(yamlPath)) {
            yamlFile = yamlPath;
            break;
        }
    }

    if (yamlFile) {
        try {
            const fileSpec = yaml.load(fs.readFileSync(yamlFile, "utf8")) as any;
            specs = {
                ...jsdocSpecs,
                ...fileSpec,
                paths: { ...(jsdocSpecs.paths || {}), ...(fileSpec.paths || {}) },
                components: { ...(jsdocSpecs.components || {}), ...(fileSpec.components || {}) },
            };
            console.log(`✅ Loaded Swagger YAML from: ${yamlFile}`);
        } catch (err) {
            console.error("Failed to parse swagger.yaml:", err);
        }
    } else {
        console.warn("⚠️  Swagger YAML file not found, using fallback");
    }

    // fallback minimal spec if nothing found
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


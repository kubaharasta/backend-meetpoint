/**
 * CLI entry point for running the database seeder.
 * Used by npm scripts: seed, seed:clear, clear-only
 */
import { main } from "../database/seeder";

main()
  .then(code => process.exit(code))
  .catch(err => {
    console.error("Seeder failed:", err);
    process.exit(1);
  });
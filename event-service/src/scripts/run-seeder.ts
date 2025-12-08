import { main } from "../database/seeder";

main()
  .then(code => process.exit(code))
  .catch(err => {
    console.error("Seeder failed:", err);
    process.exit(1);
  });
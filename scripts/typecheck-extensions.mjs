// Typechecks every UI extension that has its own tsconfig.json
import { execSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const dirs = readdirSync("extensions").filter((d) => existsSync(`extensions/${d}/tsconfig.json`));
for (const d of dirs) {
  process.stdout.write(`typecheck extensions/${d} ... `);
  execSync(`npx tsc -p extensions/${d}`, { stdio: "inherit" });
  console.log("ok");
}

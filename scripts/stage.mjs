import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));

await rm("gen/cap", { recursive: true, force: true });
await rm("gen/router", { recursive: true, force: true });
await mkdir("gen/cap", { recursive: true });
await mkdir("gen/router/web", { recursive: true });

for (const path of ["package.json", "package-lock.json", "db", "srv"]) {
  await cp(path, `gen/cap/${path}`, { recursive: true });
}
for (const path of ["package.json", "package-lock.json", "xs-app.json"]) {
  await cp(`approuter/${path}`, `gen/router/${path}`);
}
await cp("app", "gen/router/web", { recursive: true });

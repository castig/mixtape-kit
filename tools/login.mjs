// npm run login: signs in to Cloudflare in the browser. No tokens or IDs to copy.
import { spawnSync } from "node:child_process";
import { KIT, wranglerArgs } from "./common.mjs";
console.log("A browser window will open. Sign in to Cloudflare (or make a free account), then click Allow.\n");
process.exit(spawnSync(process.execPath, wranglerArgs("login", ...process.argv.slice(2)), { cwd: KIT, stdio: "inherit" }).status ?? 1);

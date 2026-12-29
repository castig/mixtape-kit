// npm run preview: runs the built tape on this computer, using the same server code Cloudflare will run.
//   npm run preview -- --phone   also reachable from a phone on the same Wi-Fi
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { KIT, readConfig, stop, wranglerArgs, wranglerConfig } from "./common.mjs";

if (!existsSync(wranglerConfig)) stop("Nothing built yet. Run: npm run build");
const { secret } = readConfig(), phone = process.argv.includes("--phone"), port = process.env.PORT || "8787";
const lan = Object.values(networkInterfaces()).flat().find(n => n.family === "IPv4" && !n.internal)?.address;
console.log(`\nPreview: http://localhost:${port}/${secret}/`);
if (phone && lan) console.log(`On a phone on this Wi-Fi: http://${lan}:${port}/${secret}/`);
console.log("Press Ctrl+C to stop.\n");
spawn(process.execPath, wranglerArgs("dev", "--config", wranglerConfig, "--port", port, "--ip", phone ? "0.0.0.0" : "127.0.0.1", "--show-interactive-dev-session=false"),
  { cwd: KIT, stdio: "inherit" }).on("exit", c => process.exit(c ?? 0));

// npm run deploy: builds, publishes to the person's own Cloudflare account, and prints the link to share.
import { spawnSync } from "node:child_process";
import { KIT, readConfig, stop, wranglerArgs, wranglerConfig } from "./common.mjs";

const node = (args, opts = {}) => spawnSync(process.execPath, args, { cwd: KIT, encoding: "utf8", ...opts });
const who = node(wranglerArgs("whoami", "--json"));
let me = {};
try { me = JSON.parse(who.stdout.slice(who.stdout.indexOf("{"))); } catch {}
if (!me.loggedIn) stop("Not signed in to Cloudflare yet. Run: npm run login");

const built = node(["tools/build.mjs"], { stdio: "inherit" });
if (built.status) process.exit(built.status);
const cfg = readConfig();
if (me.accounts?.length > 1 && !cfg.cloudflare_account_id && !process.env.CLOUDFLARE_ACCOUNT_ID)
  stop('This sign-in has more than one Cloudflare account. Add "cloudflare_account_id" to mixtape.json with the one to use:\n' +
    me.accounts.map(a => `  ${a.id}  ${a.name}`).join("\n"));

console.log("\nPublishing…");
const r = node(wranglerArgs("deploy", "--config", wranglerConfig), { stdio: ["inherit", "pipe", "pipe"], maxBuffer: 1 << 26 });
const out = r.stdout + r.stderr;
const link = out.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i);
if (r.status || !link) {
  console.error(out);
  if (/workers\.dev subdomain/i.test(out)) stop("New Cloudflare accounts need a workers.dev address first. Open https://dash.cloudflare.com/?to=/:account/workers-and-pages once\n" +
    "(opening that page sets it up), then run this again.");
  stop("Publishing didn't work. The message from Cloudflare is above.");
}
console.log(`\nIt's live. This is the link to share:\n\n  ${link[0]}/${cfg.secret}/\n\nA brand new address can take a minute or two to start working.`);

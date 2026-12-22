// Prepares a computer for working on the site. Clone the two repositories next to each other, as
// "mirasha" and "backend", then run once:   node mirasha/scripts/setup-workspace.mjs
// It writes helper files next to the two folders and local settings with their own random secrets.
// Files that already exist are never changed. The local site has its own data: nothing here
// connects to the live database, the shop or any paid service.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of ["mirasha/package.json", "backend/package.json"]) {
  if (existsSync(join(root, f))) continue;
  console.error(`Not found: ${join(root, f)}\nThe two repositories must be next to each other, in folders called "mirasha" and "backend".`);
  process.exit(1);
}

const secret = (bytes) => randomBytes(bytes).toString("hex");
const adminPath = `panel-${secret(6)}`;
const password = secret(6);
let madeEnv = 0;
function write(file, text) {
  const path = join(root, file);
  if (existsSync(path)) return console.log(`kept     ${file}`), false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`created  ${file}`);
  return true;
}
const json = (v) => JSON.stringify(v, null, 2) + "\n";

write("package.json", json({
  name: "mirasha-store",
  private: true,
  scripts: {
    dev: 'concurrently -n api,web -c green,blue "npm --prefix backend run dev" "npm --prefix mirasha run dev"',
    // not "npm --prefix": on Windows that adds this folder to their package.json as a dependency
    "install:all": "cd backend && npm install && cd ../mirasha && npm install",
    test: "npm --prefix backend test",
    "sync:catalogue": "node mirasha/scripts/sync-catalogue.mjs",
    "product-images": "node mirasha/scripts/make-product-images.mjs",
  },
  devDependencies: { concurrently: "^10.0.6" },
}));
write("CLAUDE.md", "@mirasha/CLAUDE.md\n@backend/CLAUDE.md\n");
write(".claude/launch.json", json({
  version: "0.0.1",
  configurations: [
    { name: "api", runtimeExecutable: "npm", runtimeArgs: ["--prefix", "backend", "run", "dev"], port: 4000 },
    { name: "web", runtimeExecutable: "npm", runtimeArgs: ["--prefix", "mirasha", "run", "dev"], port: 3000 },
  ],
}));
madeEnv += write("backend/.env", `# Local settings, made by setup-workspace.mjs. Never commit this file.
PORT=4000
# Empty = the data lives in backend/.data on this computer. Never put the live database here.
MONGODB_URI=
CLIENT_ORIGIN=http://localhost:3000
PUBLIC_SITE_URL=http://localhost:3000
JWT_SECRET=${secret(32)}
ADMIN_ACCOUNTS=admin@local.test:${password}
ADMIN_PATH=${adminPath}
# Prints SMS codes in the server's log instead of sending them
OTP_TEST=true
ANTHROPIC_API_KEY=
CHAT_MODEL=claude-haiku-5-5
`);
madeEnv += write("mirasha/.env.local", `# Local settings, made by setup-workspace.mjs. Never commit this file.
NEXT_PUBLIC_API_URL=http://localhost:4000
BACKEND_URL=http://localhost:4000
ADMIN_PATH=${adminPath}
NEXT_PUBLIC_SITE_URL=http://localhost:3000
`);
if (madeEnv === 1) console.log("\nOnly one of the two settings files was new: make ADMIN_PATH the same in backend/.env and mirasha/.env.local.");
console.log(`
Next:
  npm install
  npm run install:all
  npm run dev          then open http://localhost:3000
Your local admin sign-in is on the ADMIN_ACCOUNTS line of backend/.env (email:password).`);

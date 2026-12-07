// Runs before `npm run dev` / `npm start`. Prisma 7, Tailwind 4 and Next 16 load ES modules
// with require(), which older Node versions reject with a confusing error deep in the CSS
// pipeline. Same range as "engines" in package.json.
const [major, minor] = process.versions.node.split(".").map(Number);
const ok = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major >= 24;

if (!ok) {
  console.error(
    `\n  Node ${process.versions.node} is too old for this project (needs ^20.19, ^22.12 or >=24).\n` +
      `  Run:  nvm use          (reads .nvmrc → 22)\n` +
      `  Or make it the default:  nvm alias default 22\n`,
  );
  process.exit(1);
}

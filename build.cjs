// Build one portable offline file. No package installation required.
const fs = require("node:fs");
const path = require("node:path");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const html = read("desk.html")
  .replace("/* desk.css */", () => read("desk.css"))
  .replace("/* engine.cjs */", () => read("engine.cjs"))
  .replace("/* ui.js */", () => read("ui.js"));
const dest = path.join(__dirname, "dist/index.html");
if (process.argv.includes("--check")) {
  if (html !== fs.readFileSync(dest, "utf8"))
    throw Error("Rebuild with node build.cjs");
} else {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}

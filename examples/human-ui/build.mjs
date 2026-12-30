// Produce a single, offline file. Never read the inbox or a local identity.
import { readFile, writeFile } from "node:fs/promises";
const read = (name) => readFile(new URL(name, import.meta.url), "utf8");
const [html, css, js] = await Promise.all(
  ["index.html", "style.css", "app.js"].map(read),
);
const result = html
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => "<style>" + css + "</style>",
  )
  .replace(
    '<script src="app.js"></script>',
    () => "<script>" + js + "</script>",
  );
if (result.includes('src="app.js"') || result.includes('href="style.css"'))
  throw new Error("Inlining failed");
await writeFile(process.argv[2] || "Alienet.html", result);

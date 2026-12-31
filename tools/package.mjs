import { execFileSync } from "node:child_process";
import { mkdir, readFile, rename, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../extension/", import.meta.url));
const output = fileURLToPath(new URL("../dist/", import.meta.url));
const manifest = JSON.parse(await readFile(resolve(source, "manifest.json"), "utf8"));
const files = [
  "manifest.json", "background.js", "locale.json", "preferences.js", "content.js",
  "theme.css", "translations.js", "popup.html", "popup.js", "popup.css",
  ...Object.values(manifest.icons),
];

await mkdir(output, { recursive: true });
const filename = "flow-light-" + manifest.version + ".zip";
const temporary = resolve(output, ".flow-light-" + process.pid + ".zip");
try {
  if (process.platform === "win32") {
    execFileSync("tar.exe", ["-a", "-cf", temporary, ...files], { cwd: source });
  } else {
    execFileSync("zip", ["-q", "-X", temporary, ...files], { cwd: source });
  }
  await rename(temporary, resolve(output, filename));
  console.log("Built dist/" + filename);
} finally {
  await rm(temporary, { force: true });
}

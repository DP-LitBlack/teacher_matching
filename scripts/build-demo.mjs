import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The presenter file shares the actual screens and matching code. No API,
// site account, application, checkout or deployment credentials are included.
const root = fileURLToPath(new URL("../", import.meta.url));
const files = await build({
  absWorkingDir: root,
  stdin: {
    contents: `
      import { createRoot } from "react-dom/client";
      import Marketplace from "./components/marketplace";
      import "@fontsource-variable/dm-sans";
      import "@fontsource-variable/plus-jakarta-sans";
      import "./app/globals.css";
      createRoot(document.getElementById("root")).render(<Marketplace offline/>);
    `,
    loader: "tsx",
    resolveDir: root,
  },
  write: false,
  outfile: "demo.js",
  bundle: true,
  platform: "browser",
  target: "es2022",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".woff2": "dataurl" },
});
const data = (file, type) =>
  "data:" + type + ";base64," + readFileSync(resolve(root, "public", file)).toString("base64");
const icon = data("favicon.svg", "image/svg+xml");
let js = files.outputFiles.find((f) => f.path.endsWith(".js")).text.replaceAll("/favicon.svg", icon);
for (const name of readdirSync(resolve(root, "public/images")).filter((f) => f.endsWith(".webp"))) {
  js = js.replaceAll("/images/" + name, data("images/" + name, "image/webp"));
}
const css = files.outputFiles.find((f) => f.path.endsWith(".css")).text;
const licenses = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "zod",
  "@fontsource-variable/plus-jakarta-sans",
  "@fontsource-variable/dm-sans",
]
  .map((pkg) => pkg + "\n" + readFileSync(resolve(root, "node_modules", pkg, "LICENSE"), "utf8"))
  .join("\n\n");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Bandwise · Offline demo</title><link rel="icon" href="${icon}">
<style>${css}</style></head><body><div id="root"></div>
<noscript>Enable JavaScript to run this offline demonstration. <span lang="zh-CN">请启用 JavaScript 以运行离线演示。</span></noscript>
<script>${js.replace(/<\/script/gi, "<\\/script")}</script>
<!-- Third-party licenses
${licenses.replaceAll("--", "- -")}
--></body></html>`;
const output = resolve(root, "outputs");
mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, "Bandwise-Demo.html"), html);
console.log(
  "Created outputs/Bandwise-Demo.html (" + Math.round(Buffer.byteLength(html) / 1024) + " KB).",
);

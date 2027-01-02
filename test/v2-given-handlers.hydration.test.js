/**
 * Functions and objects passed to handlers, on a page sent from the server. The
 * page's own start-up script runs, as it does in a browser.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { installClientDom } from "./helpers.js";

const fixture = fileURLToPath(new URL("./fixtures/given-view.mjs", import.meta.url));
const html = execFileSync(process.execPath, [fixture], { encoding: "utf8" });

installClientDom(html.replace(/<script[\s\S]*?<\/script>/g, ""));
Object.defineProperty(globalThis, "Materia", { get: () => window.Materia });

const { default: MateriaJS } = await import("materiajs");
const { testGivenElements } = await import("./fixtures/given-tests.js");

const [, script] = html.match(/<script type="module">([\s\S]*?)<\/script>/);
new Function("MateriaJS", script.split("(await import(rootUrl)).default;")[1])(MateriaJS);

testGivenElements({ served: true });

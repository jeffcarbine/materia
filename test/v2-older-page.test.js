/**
 * A page drawn by Materia 2.0.0, as a cache could still hold it, in a browser that
 * loads this version. `page-2.0.0.json` is the output of `ssr-view.mjs` on 2.0.0.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installClientDom, flush } from "./helpers.js";

const { html, state } = JSON.parse(
  readFileSync(new URL("./fixtures/page-2.0.0.json", import.meta.url), "utf8").replaceAll(
    "GREETER_URL",
    new URL("./fixtures/greeter.js", import.meta.url).href
  )
);

installClientDom(html.replace(/<script[\s\S]*?<\/script>/g, ""));
const { default: MateriaJS } = await import("materiajs");
const materia = new MateriaJS(state);
window.Materia = globalThis.Materia = materia;

const $ = (selector) => document.querySelector(selector);

test("a page drawn by 2.0.0 updates and loads its imports", async () => {
  materia.set("user.name", "Grace");
  await flush();
  assert.equal($("#title").textContent, "Welcome, Grace");
  assert.equal($("#greeting").textContent, "Hello, Grace");

  $("#greet").click();
  $("#say").click();
  await flush();
  assert.equal($("#greet").textContent, "Hello, Grace");
  assert.equal($("#say").textContent, "hi");
});

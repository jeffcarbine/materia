/** Functions and objects passed to handlers, on elements drawn in the browser. */
import test from "node:test";
import assert from "node:assert/strict";
import { installClientDom } from "./helpers.js";

installClientDom();
const { default: MateriaJS, Bind } = await import("materiajs");
const { givenElements } = await import("./fixtures/given-elements.js");
const { testGivenElements } = await import("./fixtures/given-tests.js");

const materia = new MateriaJS({ data: { name: "Ada" }, handlers: {}, triggers: {}, delegate: {} });
window.Materia = globalThis.Materia = materia;
for (const element of givenElements()) materia.render(element, "#app");

testGivenElements({ served: false });

test("Bind keeps its handler when the only import is a function", () => {
  const shout = (text) => text.toUpperCase();
  const handler = ({ data, imports: shout }) => shout(data);

  assert.equal(Bind("name", shout, handler).handler, handler);
  assert.equal(Bind("name", shout, handler).imports, shout);
});

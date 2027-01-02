/** Key presses, classes on svg elements, and loading helpers ahead of time. */
import test from "node:test";
import assert from "node:assert/strict";
import { installClientDom, flush } from "./helpers.js";

installClientDom();
const { default: MateriaJS, Bind } = await import("materiajs");
const { Element, Input } = await import("materiajs/v2/elements");

/** Starts Materia on an empty page. */
const start = (state) => {
  const materia = new MateriaJS({ data: {}, handlers: {}, triggers: {}, delegate: {}, ...state });
  window.Materia = globalThis.Materia = materia;
  return materia;
};

for (const [type, init] of [
  ["keydown", { key: "a" }],
  ["keypress", { key: "Enter", keyCode: 13 }],
]) {
  test(`a plain ${type} handler runs without an error when nothing else listens`, async (t) => {
    const errors = t.mock.method(console, "error", () => {});
    let runs = 0;
    start().render(new Input({ id: type, [`__${type}`]: () => runs++ }), "#app");

    document
      .getElementById(type)
      .dispatchEvent(new window.KeyboardEvent(type, { bubbles: true, ...init }));
    await flush();

    assert.equal(runs, 1);
    assert.equal(errors.mock.callCount(), 0);
  });
}

test("$classList sets the classes of an svg, and updates them", async () => {
  const materia = start({ data: { size: "sm" } });
  const svg = Object.assign(new Element(), {
    tagName: "svg",
    $classList: ["icon", Bind("size")],
  });
  materia.render(svg, "#app");
  const drawn = document.querySelector("svg");
  assert.equal(drawn.getAttribute("class"), "icon sm");

  materia.set("size", "lg");
  await flush();
  assert.equal(drawn.getAttribute("class"), "icon lg");
});

test("helpers load ahead of time in browsers without requestIdleCallback", async () => {
  assert.equal(globalThis.requestIdleCallback, undefined);
  const path = new URL("./fixtures/greeter.js", import.meta.url).pathname;
  const pipe = { greet: `import::${path}` };

  start({ delegate: { click: [{ target: "none", func: "(target) => {}", pipe }] } });
  await new Promise((resolve) => setTimeout(resolve, 200));

  assert.equal(pipe.greet("Ada"), "Hello, Ada");
});

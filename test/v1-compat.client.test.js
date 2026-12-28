/**
 * v1 compatibility in the browser: legacy bindings update the DOM when data
 * changes, and legacy event keys still fire.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { installClientDom, flush } from "./helpers.js";

installClientDom();
const { default: MateriaJS } = await import("materiajs");
const el = await import("materiajs/elements");
const v2 = await import("materiajs/v2/elements");

const materia = new MateriaJS({
  data: { name: "Ada", items: ["a"] },
  handlers: {},
  triggers: {},
  delegate: {},
});
window.Materia = materia;

const $ = (selector) => document.querySelector(selector);

/** Clicks an element and returns the event, so its default action can be checked. */
const click = (element) => {
  const event = new window.MouseEvent("click", { bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event;
};

test("a bound text value updates when its data changes", async () => {
  materia.render(
    new el.P({ id: "greeting", binding: "name", textContent: (name) => `Hi ${name}` }),
    "#app"
  );
  assert.equal($("#greeting").textContent, "Hi Ada");

  materia.set("name", "Grace");
  await flush();

  assert.equal($("#greeting").textContent, "Hi Grace");
});

test("bound children re-render when an item is pushed", async () => {
  materia.render(
    new el.Ul({
      id: "list",
      binding: "items",
      children: (items) => items.map((item) => new el.Li(item)),
    }),
    "#app"
  );
  assert.equal($("#list").children.length, 1);

  materia.push("items", "b");
  await flush();

  assert.deepEqual([...$("#list").children].map((li) => li.textContent), ["a", "b"]);
});

test("a legacy `click` key runs its handler", async () => {
  let clicks = 0;
  materia.render(new el.Button({ id: "go", click: () => clicks++ }), "#app");

  $("#go").click();
  await flush();

  assert.equal(clicks, 1);
});

test("get, set, and update keep their v1 data semantics", () => {
  materia.set("user.profile.age", 30);
  materia.update("user.profile", { city: "Paris" });

  assert.equal(materia.get("user.profile.age"), 30);
  assert.equal(materia.get("user.profile.city"), "Paris");
  assert.equal(materia.get("missing.path"), "");
});

test("handlers for the same event run in the order they were registered", async () => {
  const calls = [];
  materia.render(
    new el.Div({
      id: "outer",
      click: () => calls.push("outer"),
      children: [
        new el.Button({ id: "first", click: () => calls.push("first") }),
        new el.Button({ id: "second", click: () => calls.push("second") }),
      ],
    }),
    "#app"
  );

  $("#second").click();
  await flush();

  assert.deepEqual(calls, ["outer", "second"]);
});

test("a click handler leaves the default action alone unless preventDefault asks otherwise", async () => {
  materia.render(new el.A({ id: "follow", href: "#follow", click: () => {} }), "#app");
  materia.render(
    new el.A({ id: "stay", href: "#stay", click: () => {}, preventDefault: "click" }),
    "#app"
  );

  assert.equal(click($("#follow")).defaultPrevented, false);
  assert.equal(click($("#stay")).defaultPrevented, true);
  await flush();
});

test("preventDefault still works when a v2 handler runs first", async () => {
  const calls = [];
  materia.render(new v2.Div({ __clickOutside: () => calls.push("v2 outside") }), "#app");
  materia.render(
    new el.A({
      id: "mixed",
      href: "#mixed",
      click: () => calls.push("v1 link"),
      preventDefault: "click",
    }),
    "#app"
  );

  // Checked before any waiting, because the browser follows the link right away
  assert.equal(click($("#mixed")).defaultPrevented, true);

  await flush();
  assert.deepEqual(calls, ["v2 outside", "v1 link"]);
});

test("a legacy `clickOutside` handler runs for clicks anywhere on the page", async () => {
  let clicks = 0;
  materia.render(new el.Div({ id: "panel", clickOutside: () => clicks++ }), "#app");

  const event = click(document.body);
  await flush();

  assert.equal(clicks, 1);
  assert.equal(event.defaultPrevented, false);
});

/** A page that already watches for DOM changes when it loads. */
const watchingPage = () =>
  new MateriaJS({ data: {}, handlers: {}, triggers: {}, delegate: { "attributes:open": [] } });

test("an `attributes:` handler receives the element, its pipe, and the mutation", async () => {
  const calls = [];
  watchingPage().render(
    new el.Details({
      id: "faq",
      pipe: { topic: "billing" },
      "attributes:open": (...args) => calls.push(args),
    }),
    "#app"
  );

  $("#faq").setAttribute("open", "");
  await flush();

  assert.equal(calls.length, 1);
  const [target, pipe, mutation] = calls[0];
  assert.equal(target, $("#faq"));
  assert.equal(pipe.topic, "billing");
  assert.equal(mutation.attributeName, "open");
});

test("a mutation handler works when it is the first on the page and rendered after load", async () => {
  let runs = 0;
  const page = new MateriaJS({ data: {}, handlers: {}, triggers: {}, delegate: {} });
  page.render(new el.Details({ id: "late", "attributes:open": () => runs++ }), "#app");

  $("#late").setAttribute("open", "");
  await flush();

  assert.equal(runs, 1);
});

test("a `clickOutside` handler still works after removed elements are cleaned up", async () => {
  let clicks = 0;
  watchingPage().render(new el.Div({ id: "dropdown", clickOutside: () => clicks++ }), "#app");

  // Cleanup runs half a second after the page changes
  await new Promise((resolve) => setTimeout(resolve, 600));
  click(document.body);
  await flush();

  assert.equal(clicks, 1);
});

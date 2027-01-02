/**
 * Elements whose handlers receive functions and objects through `Handle` and
 * `Bind`. Used both on a page sent from the server and on one drawn in the
 * browser, so the two can be held to the same results.
 *
 * Each button stores what its handler saw in `data-result`, as JSON.
 */
import { Bind, Import, Handle } from "materiajs";
import { Button as V1Button } from "materiajs/elements";
import { Button, P } from "materiajs/v2/elements";
import { greet } from "./greeter.js";

const greeter = Import(greet, new URL("./greeter.js", import.meta.url).href);

/** A button that runs the handler it was given, then does something of its own. */
const wrap = (id, given) =>
  new Button({
    id,
    __click: Handle({ given }, (context) => {
      context.imports.given?.(context);
      context.target.dataset.own = "ran";
    }),
  });

/** A button that stores the imports its handler received. */
const show = (id, imports) =>
  new Button({
    id,
    __click: Handle(imports, ({ target, imports }) => {
      target.dataset.result = JSON.stringify(imports);
    }),
  });

/** Objects that look like the way Materia itself stores functions and imports. */
export const lookalikes = {
  aFunction: { __materiaFunction: "(() => { window.ranData = true; })()" },
  anImport: { path: "/missing.js", componentName: "missing" },
  escaped: { __materiaData: { __materiaFunction: "window.ranData = true" } },
};

export const request = { path: "/api/list", page: 2 };

export const givenElements = () => [
  wrap("plain", ({ target, event, imports }) => {
    target.dataset.result = JSON.stringify([event.type, typeof imports.given]);
  }),
  wrap(
    "with-imports",
    Handle([greeter, "Ada"], ({ target, imports: [greet, name] }) => {
      target.dataset.result = JSON.stringify(greet(name));
    })
  ),
  wrap(
    "two-levels",
    wrap(
      "inner",
      Handle({ greeter }, ({ target, imports }) => {
        target.dataset.result = JSON.stringify(imports.greeter("Grace"));
      })
    ).__click
  ),
  wrap(
    "no-imports",
    Handle(({ target, imports }) => {
      target.dataset.result = JSON.stringify([imports]);
    })
  ),
  wrap("none"),
  // Its text is "[native code]", which a browser can't turn back into a function
  wrap("not-sendable", (() => {}).bind(null)),
  new Button({
    id: "async",
    __click: async ({ target }) => {
      await null;
      target.dataset.result = JSON.stringify("waited");
    },
  }),
  new V1Button({
    id: "async-v1",
    click: async (target) => {
      await null;
      target.dataset.result = JSON.stringify("waited");
    },
  }),
  show("request", { request }),
  show("request-alone", request),
  show("lookalikes", lookalikes),
  new P({
    id: "bound",
    $textContent: Bind("name", [(text) => text.toUpperCase()], ({ data, imports: [shout] }) => shout(data)),
  }),
];

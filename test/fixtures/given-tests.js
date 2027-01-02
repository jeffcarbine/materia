/**
 * What the elements in `given-elements.js` must do, however they got on the page.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { flush } from "../helpers.js";
import { lookalikes, request } from "./given-elements.js";

/**
 * Adds the tests. The elements must already be on the page.
 * @param {Object} options
 * @param {boolean} options.served - Whether the page was sent from the server.
 */
export const testGivenElements = ({ served }) => {
  const $ = (id) => document.getElementById(id);

  /** Clicks an element; returns what its handler stored and every error logged. */
  const click = async (t, id) => {
    const errors = t.mock.method(console, "error", () => {});
    $(id).click();
    await flush();
    const { result, own } = $(id).dataset;
    return {
      result: result && JSON.parse(result),
      own,
      errors: errors.mock.calls.map(({ arguments: parts }) => parts.map(String).join(" ")),
    };
  };

  test("a handler passed to another one runs, with what the outer handler gives it", async (t) => {
    assert.deepEqual(await click(t, "plain"), {
      result: ["click", "function"],
      own: "ran",
      errors: [],
    });
  });

  test("a handler passed with Handle gets its own imports", async (t) => {
    assert.deepEqual(await click(t, "with-imports"), { result: "Hello, Ada", own: "ran", errors: [] });
  });

  test("a handler passed with Handle but no imports doesn't see the outer handler's", async (t) => {
    assert.deepEqual(await click(t, "no-imports"), { result: [null], own: "ran", errors: [] });
  });

  test("a passed handler can hold another one", async (t) => {
    assert.deepEqual(await click(t, "two-levels"), { result: "Hello, Grace", own: "ran", errors: [] });
  });

  test("a handler left out is undefined", async (t) => {
    assert.deepEqual(await click(t, "none"), { result: undefined, own: "ran", errors: [] });
  });

  test("a function passed to a Bind can be called, also after an update", async () => {
    assert.equal($("bound").textContent, "ADA");

    window.Materia.set("name", "Grace");
    await flush();
    assert.equal($("bound").textContent, "GRACE");
  });

  for (const id of ["async", "async-v1"]) {
    test(`an async handler runs (${id})`, async (t) => {
      assert.deepEqual(await click(t, id), { result: "waited", own: undefined, errors: [] });
    });
  }

  test("an object with a path reaches the handler unchanged", async (t) => {
    assert.deepEqual((await click(t, "request")).result, { request });
    assert.deepEqual((await click(t, "request-alone")).result, request);
  });

  test("data that looks like Materia's own format is passed on, never run or loaded", async (t) => {
    assert.deepEqual(await click(t, "lookalikes"), { result: lookalikes, own: undefined, errors: [] });
    assert.equal(window.ranData, undefined);
  });

  if (served) {
    test("a function that can't be sent as text is reported, and the rest still runs", async (t) => {
      const { own, errors } = await click(t, "not-sendable");

      assert.equal(own, "ran");
      assert.equal(errors.length, 1);
      assert.match(errors[0], /can't be used in the browser/);
    });
  }
};

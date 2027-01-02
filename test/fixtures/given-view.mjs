/** Renders `givenElements` on the server and prints the page as it would be sent. */
import MateriaJS from "materiajs";
import { Html, Head, Body } from "materiajs/v2/elements";
import { waitForServerDocument } from "../helpers.js";
import { givenElements } from "./given-elements.js";

const materia = new MateriaJS();
await waitForServerDocument(materia);
materia.set("name", "Ada");

process.stdout.write(
  materia.render(new Html({ $children: [new Head({}), new Body({ $children: givenElements() })] }))
);

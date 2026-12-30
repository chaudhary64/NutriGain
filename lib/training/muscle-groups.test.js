import assert from "node:assert/strict";
import test from "node:test";
import { buildExerciseSections } from "./muscle-groups.js";

const row = { _id: "row", muscleGroup: "Back" };
const press = { _id: "press", muscleGroup: "Chest" };
const fly = { _id: "fly", muscleGroup: "Chest" };
const raise = { _id: "raise", muscleGroup: "Shoulders" };
const library = [row, press, fly, raise];

test("overlapping groups keep schedule order and show each exercise once", () => {
  assert.deepEqual(buildExerciseSections(library, ["Push", "Chest", "Back"]), [
    { group: "Chest", exercises: [press, fly] },
    { group: "Shoulders", exercises: [raise] },
    { group: "Back", exercises: [row] },
  ]);
});

test("custom picks preserve order within groups and skip missing exercises", () => {
  const picks = ["row", "fly", "removed", "press", "fly"];
  assert.deepEqual(buildExerciseSections(library, ["Push"], picks), [
    { group: "Chest", exercises: [fly, press] },
    { group: "Back", exercises: [row] },
  ]);
});

test("explicit picks override rest days and an empty list clears defaults", () => {
  assert.deepEqual(buildExerciseSections(library, ["Rest Day"]), []);
  assert.deepEqual(buildExerciseSections(library, ["Rest Day"], ["row"]), [
    { group: "Back", exercises: [row] },
  ]);
  assert.deepEqual(buildExerciseSections(library, ["Push"], []), []);
});

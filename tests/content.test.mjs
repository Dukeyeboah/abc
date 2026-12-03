import test from "node:test";
import assert from "node:assert/strict";
import {
  projects,
  categories,
  filterProjects,
  isFilter,
  talks,
} from "../src/content.ts";
test("every project has a unique URL-safe slug and a supported category", () => {
  assert.equal(new Set(projects.map((p) => p.slug)).size, projects.length);
  for (const project of projects) {
    assert.match(project.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(project.title.trim());
    assert.ok(categories.some((c) => c.id === project.category));
  }
});
test("category filters partition the catalogue without losing projects", () => {
  assert.deepEqual(filterProjects("all"), projects);
  const results = categories.flatMap((c) => filterProjects(c.id));
  assert.equal(results.length, projects.length);
  assert.equal(new Set(results.map((p) => p.slug)).size, projects.length);
  for (const c of categories)
    assert.ok(filterProjects(c.id).every((p) => p.category === c.id));
});
test("unrecognised URL filters cannot become active categories", () => {
  for (const invalid of [null, "", "Art", "<script>", "unknown"])
    assert.equal(isFilter(invalid), false);
  for (const valid of ["all", "art", "biology", "cognition"])
    assert.equal(isFilter(valid), true);
});
test("speaking entries remain distinct and have locations", () => {
  assert.equal(new Set(talks.map((t) => t[0])).size, talks.length);
  assert.ok(talks.every(([name, location]) => name.trim() && location.trim()));
});

import {
  makeLayout,
  exchangeNeighbours,
  slots,
} from "../src/components/scatter-layout.ts";
test("randomized scenes retain every unique slot and finite depth", () => {
  for (const value of [0, 0.25, 0.5, 0.99]) {
    const layout = makeLayout(() => value);
    assert.equal(layout.length, slots.length);
    assert.equal(
      new Set(layout.map((p) => `${p.x},${p.y}`)).size,
      slots.length,
    );
    assert.ok(
      layout.every((p) => Number.isFinite(p.z) && Math.abs(p.z) <= 0.425),
    );
  }
});
test("position exchanges preserve all cards and their depth without mutating the layout", () => {
  const layout = makeLayout(() => 0.4),
    before = structuredClone(layout);
  const exchanged = exchangeNeighbours(layout, () => 0.5);
  assert.deepEqual(layout, before);
  assert.deepEqual(
    exchanged.map((p) => `${p.x},${p.y}`).sort(),
    layout.map((p) => `${p.x},${p.y}`).sort(),
  );
  assert.deepEqual(
    exchanged.map((p) => p.z),
    layout.map((p) => p.z),
  );
  assert.equal(
    exchanged.filter((p, i) => p.x !== layout[i].x || p.y !== layout[i].y)
      .length,
    2,
  );
});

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

import { makeLayout, slots } from "../src/components/scatter-layout.ts";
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
test("refreshes shuffle starting positions while preserving each card size", () => {
  const a = makeLayout(() => 0.1),
    b = makeLayout(() => 0.9);
  assert.notDeepEqual(
    a.map((p) => [p.x, p.y]),
    b.map((p) => [p.x, p.y]),
  );
  assert.deepEqual(
    a.map((p) => [p.width, p.ratio]),
    b.map((p) => [p.width, p.ratio]),
  );
  assert.notDeepEqual(
    a.map((p) => p.phase),
    b.map((p) => p.phase),
  );
});

import { createSeed, validateDraft, safeLink } from "../src/admin/model.ts";
import { applyDraft } from "../src/content.ts";
test("seed draft is valid and edits are isolated from original content", () => {
  const draft = createSeed();
  assert.deepEqual(validateDraft(draft), []);
  draft.projects[0].title = "Changed";
  assert.notEqual(createSeed().projects[0].title, "Changed");
});
test("draft validation protects reserved routes, unique URLs and layout limits", () => {
  const draft = createSeed();
  draft.projects.push({ ...draft.projects[0], id: "extra" });
  draft.pages.push({
    id: "page",
    title: "Admin",
    slug: "admin",
    intro: "",
    visible: true,
    sections: [],
  });
  const errors = validateDraft(draft).join(" ");
  assert.match(errors, /nine hero/);
  assert.match(errors, /three Highlights/);
  assert.match(errors, /used twice/);
  assert.match(errors, /reserved/);
});
test("links reject executable protocols, malformed hosts and disguised external paths", () => {
  for (const bad of [
    "javascript:alert(1)",
    "//example.com",
    "/\\example.com",
    "https://",
    "https://a b.com",
    "https://user:pass@example.com",
  ])
    assert.equal(safeLink(bad), false, bad);
  for (const good of ["/work/project", "https://example.com/talk?q=1", ""])
    assert.equal(safeLink(good), true, good);
  assert.equal(safeLink("/work", false), false);
});
test("draft adapter hides unpublished projects and retains speaking links and dates", () => {
  const draft = createSeed();
  draft.projects[0].visible = false;
  draft.talks[0].date = "2027";
  draft.talks[0].url = "https://example.com/talk";
  draft.talks[1].visible = false;
  applyDraft(draft);
  assert.equal(projects.length, draft.projects.length - 1);
  assert.ok(!filterProjects("all").some((p) => p.id === draft.projects[0].id));
  assert.equal(talks.length, draft.talks.length - 1);
  assert.match(talks[0][1], /2027/);
  assert.equal(talks[0][2], "https://example.com/talk");
});

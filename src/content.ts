import * as seed from "./seed-content.ts";
import type { ContentDraft } from "./admin/model";
export type { Category, Filter, Project } from "./seed-content.ts";
export const categories = seed.categories;
export let projects = seed.projects;
export let talks = seed.talks;
export let biography: ContentDraft["biography"] = seed.biography;
export let press = seed.press;
export let experience = seed.experience;
export let fellowships = seed.fellowships;
export let contact = seed.contact;
export let draftContent: ContentDraft | null = null;
export function applyDraft(d: ContentDraft) {
  draftContent = d;
  projects = d.projects.filter((p) => p.visible);
  talks = d.talks
    .filter((t) => t.visible)
    .map((t) => [
      t.title,
      [t.location, t.date].filter(Boolean).join(" · "),
      t.url,
    ]);
  biography = d.biography;
  press = d.press;
  experience = d.experience;
  fellowships = d.fellowships;
  contact = { email: d.settings.email };
}
export function filterProjects(filter: seed.Filter) {
  return projects.filter((p) => filter === "all" || p.category === filter);
}
export const isFilter = seed.isFilter;

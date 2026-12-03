import {
  projects,
  talks,
  biography,
  press,
  experience,
  fellowships,
} from "../seed-content.ts";
import type { Project } from "../seed-content.ts";
export type ManagedProject = Project & {
  id: string;
  visible: boolean;
  hero: boolean;
};
export type Talk = {
  id: string;
  title: string;
  location: string;
  date: string;
  url: string;
  featured: boolean;
  visible: boolean;
};
export type MediaAsset = { id: string; name: string; src: string; alt: string };
export type Section = {
  id: string;
  type: "text" | "image" | "gallery" | "projects";
  title: string;
  text: string;
  image: string;
  alt: string;
  gallery: { src: string; alt: string }[];
  projectIds: string[];
};
export type Page = {
  id: string;
  title: string;
  slug: string;
  intro: string;
  visible: boolean;
  sections: Section[];
};
export type NavItem = {
  id: string;
  label: string;
  href: string;
  visible: boolean;
};
export interface ContentDraft {
  version: 1;
  updatedAt: string;
  projects: ManagedProject[];
  talks: Talk[];
  pages: Page[];
  media: MediaAsset[];
  biography: typeof biography & { portraitAlt?: string };
  press: string[][];
  experience: string[][];
  fellowships: string[][];
  home: { heading: string; intro: string; note: string };
  settings: {
    email: string;
    instagram: string;
    linkedin: string;
    representation: string;
    headerBio: string;
    description: string;
    navigation: NavItem[];
  };
}
export const uid = () => crypto.randomUUID();
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export function createSeed(): ContentDraft {
  return {
    version: 1,
    updatedAt: "",
    projects: projects.map((p) => ({
      ...structuredClone(p),
      id: p.slug,
      visible: true,
      hero: true,
    })),
    talks: talks.map(([title, location], i) => ({
      id: `talk-${i}`,
      title,
      location,
      date: "",
      url: "",
      featured: [2, 0, 26, 1, 12, 4, 6, 23, 13, 8].includes(i),
      visible: true,
    })),
    pages: [],
    media: [],
    biography: { ...biography },
    press: structuredClone(press),
    experience: structuredClone(experience),
    fellowships: structuredClone(fellowships),
    home: {
      heading:
        "Ash Baccus-Clark is a molecular and cellular biologist and multidisciplinary artist.",
      intro:
        "Her work uses new media and story to explore deep learning, cognition, memory, race, trauma and systems of belief. She trained at UC San Francisco and wrote and produced NeuroSpeculative AfroFeminism at Hyphen-Labs.",
      note: "Now consulting on VR production and developing a first feature film.",
    },
    settings: {
      email: "ashbaccus@gmail.com",
      instagram: "https://www.instagram.com/ashbaccusclark/",
      linkedin: "https://www.linkedin.com/in/ashbaccusclark/",
      representation: "Mssng Peces",
      headerBio: "Molecular & cellular biologist, artist. Los Angeles + Berlin",
      description:
        "Ash Baccus-Clark is a molecular and cellular biologist and multidisciplinary artist exploring art, biology, and cognition.",
      navigation: [
        { id: "work", label: "Work", href: "/work", visible: true },
        { id: "speaking", label: "Speaking", href: "/speaking", visible: true },
        { id: "about", label: "About", href: "/about", visible: true },
      ],
    },
  };
}
export function safeLink(value: string, internal = true) {
  if (!value) return true;
  if (/[\\\u0000-\u0020]/.test(value)) return false;
  if (internal && /^\/(?!\/)/.test(value)) return true;
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !!url.hostname &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export function validateDraft(d: ContentDraft): string[] {
  const errors: string[] = [];
  if (d.projects.filter((p) => p.visible && p.hero).length > 9)
    errors.push("Choose no more than nine hero projects.");
  if (d.projects.filter((p) => p.visible && p.featured).length > 3)
    errors.push("Choose no more than three Highlights projects.");
  for (const [label, items] of [
    ["Project", d.projects],
    ["Page", d.pages],
  ] as const) {
    const slugs = new Set<string>();
    for (const item of items) {
      if (!item.title.trim()) errors.push(`${label} titles cannot be empty.`);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug))
        errors.push(
          `${item.title || label}: use a URL made of lowercase words and hyphens.`,
        );
      if (slugs.has(item.slug))
        errors.push(`${label} URL “${item.slug}” is used twice.`);
      slugs.add(item.slug);
    }
  }
  for (const p of d.pages)
    if (
      ["admin", "work", "about", "speaking", "assets", "api"].includes(p.slug)
    )
      errors.push(`“${p.slug}” is reserved. Choose a different page URL.`);
  for (const t of d.talks) {
    if (!t.title.trim()) errors.push("Speaking entries need a title.");
    if (!safeLink(t.url, false))
      errors.push(`${t.title}: use a full https:// event link.`);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.settings.email))
    errors.push("Enter a valid contact email.");
  for (const value of [d.settings.instagram, d.settings.linkedin])
    if (!safeLink(value, false))
      errors.push("Social links must start with https://.");
  for (const n of d.settings.navigation) {
    if (!n.label.trim()) errors.push("Navigation items need a label.");
    if (!n.href || !safeLink(n.href))
      errors.push("Navigation links must be a site path or full https:// URL.");
  }
  return [...new Set(errors)];
}
export function newSection(type: Section["type"]): Section {
  return {
    id: uid(),
    type,
    title: "",
    text: "",
    image: "",
    alt: "",
    gallery: [],
    projectIds: [],
  };
}

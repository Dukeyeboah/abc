export type Category = "art" | "biology" | "cognition";
export type Filter = Category | "all";
export interface Project {
  slug: string;
  title: string;
  category: Category;
  year?: string;
  format: string;
  image?: string;
  imageAlt?: string;
  description?: string;
  body?: string;
  featured?: boolean;
  gallery?: { src: string; alt: string }[];
}
export const categories: { id: Category; letter: string; label: string }[] = [
  { id: "art", letter: "a", label: "art" },
  { id: "biology", letter: "b", label: "biology" },
  { id: "cognition", letter: "c", label: "cognition" },
];
export const contact = { email: "ashbaccus@gmail.com" };
export const biography = {
  intro:
    "Ash Baccus-Clark is a Los Angeles–based molecular and cellular biologist and multidisciplinary artist. Her work uses new media and story to explore deep learning, cognition, memory, race, trauma and systems of belief.",
  detail:
    "She currently consults on virtual reality production and is developing a first feature film. At Hyphen-Labs she was Director of Brand Marketing and Research, and wrote and produced NeuroSpeculative AfroFeminism. Before that she managed brands at Warby Parker and worked as a molecular biologist at UC San Francisco, in cell and developmental biology with a focus on stem cells.",
  portrait: "",
};
// Add image paths here (for example /images/nsaf-cover.jpg). Empty paths intentionally render blank media.
export const projects: Project[] = [
  {
    slug: "neurospeculative-afrofeminism",
    title: "NeuroSpeculative AfroFeminism",
    category: "art",
    year: "2017",
    format: "VR experience and speculative products",
    featured: true,
    description:
      "A transmedia project about Black women’s bodies, minds and safety, told through speculative products, emerging technology and cognitive research. Made by and for women of color.",
    body: "The VR chapter opens in a neurocosmetology lab, where neuroscience and beauty meet. A speculative space for exploring identity, perception and the possibilities of new realities.",
  },
  {
    slug: "miraculous-futures",
    title: "Miraculous Futures",
    category: "cognition",
    format: "Research and storytelling",
    featured: true,
  },
  {
    slug: "untitled-feature-film",
    title: "Untitled feature film",
    category: "art",
    year: "In development",
    format: "Film",
    featured: true,
  },
  {
    slug: "zero-to-start",
    title: "Zero to Start, podcast",
    category: "cognition",
    format: "Podcast",
  },
  {
    slug: "mit-cast-residency",
    title: "Residency, MIT CAST",
    category: "biology",
    format: "Research residency",
  },
  {
    slug: "vr-production",
    title: "VR production",
    category: "art",
    format: "Consulting and production",
  },
  {
    slug: "preparing-for-our-biological-futures",
    title: "Preparing for our Biodigital Future",
    category: "biology",
    format: "Research",
  },
  {
    slug: "hyphen-labs",
    title: "Hyphen-Labs",
    category: "biology",
    format: "Art, technology and research",
  },
  {
    slug: "rlabs-residency",
    title: "RLabs XR residency",
    category: "art",
    format: "XR residency",
  },
];
export const talks = [
  ["Lorentz Center, keynote", "Leiden"],
  ["HAU, ddgtl fmnsm HOT MESS", "Berlin"],
  ["Transmediale", "Berlin"],
  ["Ethel’s Club", "New York"],
  ["Black Comix Fest, BAM", "Brooklyn"],
  ["Sundance Lab", "Detroit + Philadelphia"],
  ["Primer Gray Area Festival", "San Francisco"],
  ["Black Public Media Symposium, Google", "New York"],
  ["Outfest", "Los Angeles"],
  ["Career Panel, Apollo Theater", "New York"],
  ["Afrofuturist Symposium, Villanova", "Philadelphia"],
  ["American Alliance of Museums", "Detroit"],
  ["Playtest, Library of Congress", "Washington, DC"],
  ["Yale University", "New Haven"],
  ["CRCI Conference, Brown University", "Providence"],
  ["Vassar College", "Poughkeepsie"],
  ["The New School", "New York"],
  ["Parsons", "New York"],
  ["School of Visual Arts", "New York"],
  ["4A’s Create Tech", "New York"],
  ["PBS Tech Conference", "Las Vegas"],
  ["Duke University", "Durham"],
  ["University of Colorado", "Boulder"],
  ["Nederlands Film Festival", "Utrecht"],
  ["Digifem Festival", "Hamburg"],
  ["HFBK Hamburg", "Hamburg"],
  ["Harvard University", "Cambridge, MA"],
];
export const press = [
  ["Reality Bites", "The New Yorker"],
  ["A Scarf Darkly", "The New Yorker"],
  ["A Speculative Neuroscientist", "Adweek"],
  ["Building Empowering Spaces", "VICE"],
  ["Women of Color Using VR", "Broadly"],
  ["Black Women Dive Into VR", "The Root"],
  ["VR development for beginners", "Zero to Start"],
];
export const fellowships = [
  ["United States Artists, Media", "2019"],
  ["Ida Ely Rubin Artist in Residence", "MIT CAST"],
  ["RLab XR Beta Resident", "RLabs"],
];
export const experience = [
  ["VR production consultant", "Now"],
  ["Director of Brand Marketing + Research", "Hyphen-Labs"],
  ["Brand Manager", "Warby Parker"],
  ["Molecular Biologist", "UCSF"],
];
export function filterProjects(filter: Filter) {
  return projects.filter((p) => filter === "all" || p.category === filter);
}
export function isFilter(value: string | null): value is Filter {
  return value === "all" || categories.some((c) => c.id === value);
}

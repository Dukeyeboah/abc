import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  biography,
  draftContent,
  categories,
  contact,
  experience,
  fellowships,
  filterProjects,
  isFilter,
  press,
  projects,
  talks,
} from "./content";
import type { Category, Filter, Project } from "./content";
import FloatingProjects from "./components/FloatingProjects";
import {
  AbacusName,
  OpeningIntro,
  useMediaQuery,
  useScrollReveals,
} from "./components/motion";
import "./styles.css";
import "./motion.css";

function Dots({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-dots ${className}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
function Tag({ category }: { category: Category }) {
  return <span className={`tag ${category}`} aria-hidden="true" />;
}
function Email({
  children = "Get in touch",
  className = "button",
  subject = "",
}: {
  children?: React.ReactNode;
  className?: string;
  subject?: string;
}) {
  return (
    <a
      className={className}
      href={`mailto:${contact.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`}
    >
      {children}
    </a>
  );
}
function Media({
  src,
  alt = "",
  className = "",
  eager = false,
}: {
  src?: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <div
      className={`media ${className} ${!src || failed ? "is-placeholder" : ""}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="sr-only">
          Image to be added{alt ? `: ${alt}` : ""}
        </span>
      )}
    </div>
  );
}
function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);
  return (
    <header className={`header ${open ? "menu-is-open" : ""}`}>
      <Link className="brand" to="/" aria-label="Ash Baccus-Clark home">
        <Dots />
        <span>Ash Baccus-Clark</span>
      </Link>
      <span className="header-bio">
        {draftContent?.settings.headerBio ||
          "Molecular & cellular biologist, artist. Los Angeles + Berlin"}
      </span>
      <button
        ref={toggle}
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
        <span className="menu-icon" aria-hidden="true">
          <i />
          <i />
        </span>
      </button>
      <nav
        id="navigation"
        className={`nav ${open ? "is-open" : ""}`}
        aria-label="Main navigation"
      >
        {(
          draftContent?.settings.navigation || [
            { id: "work", label: "Work", href: "/work", visible: true },
            {
              id: "speaking",
              label: "Speaking",
              href: "/speaking",
              visible: true,
            },
            { id: "about", label: "About", href: "/about", visible: true },
          ]
        )
          .filter((n) => n.visible)
          .map((n) =>
            n.href.startsWith("/") ? (
              <NavLink key={n.id} to={n.href}>
                {n.label}
              </NavLink>
            ) : (
              <a
                key={n.id}
                href={n.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {n.label}
              </a>
            ),
          )}
        <div className="mobile-menu-footer">
          <Dots />
          <p>Art, biology, cognition.</p>
          <Email className="text-link" />
        </div>
      </nav>
    </header>
  );
}
function Footer() {
  return (
    <footer className="footer">
      <div>
        <Email className="meta footer-contact">Contact</Email>
        <Email className="footer-link">{contact.email}</Email>
      </div>
      <div>
        <span className="meta">Talks and workshops</span>
        <Email className="footer-link" subject="Speaking enquiry">
          Booking virtual and in-person
        </Email>
      </div>
      <div>
        <span className="meta">Representation</span>
        <span className="footer-link">
          {draftContent?.settings.representation || "Mssng Peces"}
        </span>
      </div>
      <div>
        <span className="meta">Elsewhere</span>
        <span className="footer-socials">
          <a
            href={
              draftContent?.settings.instagram ||
              "https://www.instagram.com/ashbaccusclark/"
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          ,{" "}
          <a
            href={
              draftContent?.settings.linkedin ||
              "https://www.linkedin.com/in/ashbaccusclark/"
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
        </span>
      </div>
      <div className="footer-bottom">
        <Link to="/" aria-label="Back to home">
          <Dots />
        </Link>
        <span>© {new Date().getFullYear()} Ash Baccus-Clark</span>
      </div>
    </footer>
  );
}
function FilterButtons({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (filter: Filter) => void;
}) {
  return (
    <div
      className="filters"
      role="group"
      aria-label="Filter projects by discipline"
    >
      <button aria-pressed={value === "all"} onClick={() => onChange("all")}>
        <span className="tag all" />
        All projects
      </button>
      {categories.map((c) => (
        <button
          key={c.id}
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
        >
          <Tag category={c.id} />
          <span className="filter-letter">{c.letter}</span>
          {c.label}
        </button>
      ))}
    </div>
  );
}
function useFilter() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("category");
  const filter: Filter = isFilter(raw) ? raw : "all";
  function setFilter(value: Filter) {
    setParams(value === "all" ? {} : { category: value }, {
      replace: true,
      preventScrollReset: true,
    });
  }
  return [filter, setFilter] as const;
}
function ProjectCard({ project }: { project: Project }) {
  return (
    <Link to={`/work/${project.slug}`} className="project-card">
      <div className="card-image">
        <Media src={project.image} alt={project.imageAlt || project.title} />
      </div>
      <div className="card-caption">
        <Tag category={project.category} />
        <span>{project.title}</span>
        {project.year && <span className="card-year">{project.year}</span>}
      </div>
    </Link>
  );
}
function Listing({ rows }: { rows: string[][] }) {
  return (
    <ul className="listing">
      {rows.map(([label, detail, url], index) => (
        <li key={label} style={{ "--row-index": index } as React.CSSProperties}>
          <span>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {label} ↗
              </a>
            ) : (
              label
            )}
          </span>
          <span>{detail}</span>
        </li>
      ))}
    </ul>
  );
}
function SectionHead({
  title,
  extra,
}: {
  title: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {extra && <span>{extra}</span>}
    </div>
  );
}
function Home({ ready }: { ready: boolean }) {
  const [filter, setFilter] = useFilter();
  const selectedTalks = draftContent
    ? draftContent.talks
        .filter((t) => t.visible && t.featured)
        .slice(0, 10)
        .map((t) => [
          t.title,
          [t.location, t.date].filter(Boolean).join(" · "),
          t.url,
        ])
    : [
        talks[2],
        talks[0],
        talks[26],
        talks[1],
        talks[12],
        talks[4],
        talks[6],
        talks[23],
        talks[13],
        talks[8],
      ];
  return (
    <>
      <section className="home-hero">
        <h1>
          <AbacusName play={ready} words />
        </h1>
        <FilterButtons value={filter} onChange={setFilter} />
        <FloatingProjects filter={filter} onFilter={setFilter} ready={ready} />
      </section>
      <section className="home-speaking">
        <SectionHead title="Speaking" extra={talks.length} />
        <div className="two-columns">
          <Listing rows={selectedTalks.slice(0, 5)} />
          <Listing rows={selectedTalks.slice(5)} />
        </div>
        <div className="section-actions">
          <Link className="text-link" to="/speaking">
            All {talks.length} talks
          </Link>
          <Email className="button outline" subject="Speaking enquiry">
            Book a talk
          </Email>
        </div>
      </section>
      <section className="intro-grid">
        <h2>
          {draftContent?.home.heading ||
            "Ash Baccus-Clark is a molecular and cellular biologist and multidisciplinary artist."}
        </h2>
        <p>
          {draftContent?.home.intro ||
            "Her work uses new media and story to explore deep learning, cognition, memory, race, trauma and systems of belief. She trained at UC San Francisco and wrote and produced NeuroSpeculative AfroFeminism at Hyphen-Labs."}
        </p>
        <div>
          <p>
            {draftContent?.home.note ||
              "Now consulting on VR production and developing a first feature film."}
          </p>
          <Email />
        </div>
      </section>
      <section className="highlights">
        <SectionHead title="Highlights" extra="Selected work" />
        <div className="project-grid">
          {projects
            .filter((p) => p.featured)
            .map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
        </div>
        <Link className="text-link all-work" to="/work">
          All work
        </Link>
      </section>
      <section className="home-about">
        <Media
          src={biography.portrait}
          alt={biography.portraitAlt ?? "Portrait of Ash Baccus-Clark"}
          className="portrait"
        />
        <div>
          <h2>Working at the intersection of art, biology and cognition.</h2>
          <p>{biography.intro}</p>
          <Link className="text-link" to="/about">
            More about Ash
          </Link>
          <div className="press-preview">
            <SectionHead title="Selected press" />
            <Listing rows={press.slice(0, 4)} />
          </div>
        </div>
      </section>
    </>
  );
}
function Beads({
  filter,
  setFilter,
}: {
  filter: Filter;
  setFilter: (value: Filter) => void;
}) {
  return (
    <div className="bead-system">
      {categories.map((c) => (
        <div
          className={`bead-row ${filter !== "all" && filter !== c.id ? "muted" : ""}`}
          key={c.id}
        >
          <button
            className="bead-label"
            aria-pressed={filter === c.id}
            onClick={() => setFilter(filter === c.id ? "all" : c.id)}
            aria-label={`Filter ${c.label}`}
          >
            <span>{c.letter}</span> {c.label}
          </button>
          <div className="bead-track">
            <div className="beads">
              {projects
                .filter((p) => p.category === c.id)
                .map((p, index) => (
                  <Link
                    key={p.slug}
                    to={`/work/${p.slug}`}
                    className={`bead ${c.id}`}
                    style={{ "--bead-index": index } as React.CSSProperties}
                    aria-label={p.title}
                  >
                    <span className="bead-tooltip">{p.title}</span>
                  </Link>
                ))}
            </div>
            <span className="bead-line" />
          </div>
          <span className="bead-count">
            {projects.filter((p) => p.category === c.id).length} projects
          </span>
        </div>
      ))}
      <div className="bead-help">
        <span>
          Click a row to filter. Hover a bead to name it, click to open.
        </span>
        <button
          className="text-link"
          onClick={() => setFilter("all")}
          disabled={filter === "all"}
        >
          Show all
        </button>
      </div>
    </div>
  );
}
function Work() {
  const [filter, setFilter] = useFilter();
  const visible = filterProjects(filter);
  return (
    <>
      <div className="page-heading">
        <h1>Work</h1>
        <p>
          Art, biology and cognition.
          <br />A collection of projects, research and collaborations.
        </p>
      </div>
      <Beads filter={filter} setFilter={setFilter} />
      <section className="work-results">
        <SectionHead
          title={
            filter === "all"
              ? "All work"
              : categories.find((c) => c.id === filter)!.label
          }
          extra={<span role="status">{visible.length} projects</span>}
        />
        <div className="project-grid">
          {visible.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      </section>
    </>
  );
}
function ProjectPage() {
  const { slug } = useParams();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return <NotFound />;
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  return (
    <article className="project-detail">
      <Link to="/work" className="text-link back-link">
        All work
      </Link>
      <div className="project-title">
        <span className="eyebrow">
          <Tag category={project.category} />
          {project.category}
          {project.year ? `, ${project.year}` : ""}
        </span>
        <h1>{project.title}</h1>
      </div>
      <div className="project-meta">
        <span>{project.format}</span>
        <span>
          {project.slug === "neurospeculative-afrofeminism"
            ? "Written and produced at Hyphen-Labs"
            : "Art, biology, cognition"}
        </span>
        <span>{project.year || "Selected work"}</span>
      </div>
      <Media
        src={project.image}
        alt={project.imageAlt || project.title}
        className="project-hero"
        eager
      />
      <div className="project-story">
        <span className="meta">About the project</span>
        <div>
          <h2>{project.description || project.title}</h2>
          <p>{project.body || "More about this project will be added soon."}</p>
        </div>
      </div>
      <div className="project-gallery">
        {(project.gallery?.length
          ? project.gallery
          : [
              { src: "", alt: "" },
              { src: "", alt: "" },
              { src: "", alt: "" },
            ]
        ).map((_, i) => (
          <Media
            key={i}
            src={project.gallery?.[i]?.src}
            alt={
              project.gallery?.[i]?.alt || `${project.title}, detail ${i + 1}`
            }
          />
        ))}
      </div>
      <div className="project-credits">
        <Listing
          rows={[
            ["Discipline", project.category],
            ["Format", project.format],
            ["Enquiries", contact.email],
          ]}
        />
      </div>
      <Link className="next-project" to={`/work/${next.slug}`}>
        <span className="meta">Next project</span>
        <span>
          {next.title}
          <Tag category={next.category} />
        </span>
      </Link>
    </article>
  );
}
function About() {
  return (
    <>
      <section className="about-intro">
        <div>
          <Media
            src={biography.portrait}
            alt={biography.portraitAlt ?? "Portrait of Ash Baccus-Clark"}
            className="portrait"
            eager
          />
        </div>
        <div>
          <h1 className="about-abacus" aria-label="about abc">
            <span className="about-abacus-text" aria-hidden="true">
              <span>about</span> <span>a</span>
              <span>b</span>
              <span>c</span>
            </span>
            <Dots />
          </h1>
          <p className="lead">{biography.intro}</p>
          <p>{biography.detail}</p>
          <Email />
        </div>
      </section>
      <section className="record">
        <SectionHead title="Record" />
        <div className="record-grid">
          <div>
            <h3>Fellowships and residencies</h3>
            <Listing rows={fellowships} />
          </div>
          <div>
            <h3>Experience</h3>
            <Listing rows={experience} />
          </div>
          <div>
            <h3>Press</h3>
            <Listing rows={press} />
          </div>
        </div>
      </section>
    </>
  );
}
function Speaking() {
  return (
    <>
      <div className="page-heading speaking-heading">
        <h1>Speaking</h1>
        <div>
          <p>
            Lectures on technology, identity, neuroscience and systems of
            belief, at universities, festivals and companies across the US and
            Europe.
          </p>
          <Email subject="Speaking enquiry">Book a talk</Email>
        </div>
      </div>
      <section className="talks">
        <SectionHead title="All talks" extra={talks.length} />
        <div className="two-columns">
          <Listing rows={talks.slice(0, Math.ceil(talks.length / 2))} />
          <Listing rows={talks.slice(Math.ceil(talks.length / 2))} />
        </div>
      </section>
    </>
  );
}
function NotFound() {
  return (
    <section className="not-found">
      <span className="meta">Page not found</span>
      <h1>Back to the beginning.</h1>
      <p>This page doesn’t exist. Explore the work or return home.</p>
      <Link className="button" to="/">
        Back home
      </Link>
    </section>
  );
}
function RouteEffects({
  ready,
  reduced,
}: {
  ready: boolean;
  reduced: boolean;
}) {
  const { pathname } = useLocation();
  useScrollReveals(pathname, ready, reduced);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const project = projects.find((p) => pathname === `/work/${p.slug}`);
    const title =
      project?.title ||
      draftContent?.pages.find((p) => p.visible && pathname === `/${p.slug}`)
        ?.title ||
      { "/work": "Work", "/about": "About", "/speaking": "Speaking" }[
        pathname
      ] ||
      "";
    document.title = title
      ? `${title} — Ash Baccus-Clark`
      : "Ash Baccus-Clark — Art, biology, cognition";
  }, [pathname]);
  return null;
}
function ContentPage() {
  const { pageSlug } = useParams();
  const page = draftContent?.pages.find(
    (p) => p.slug === pageSlug && p.visible,
  );
  if (!page) return <NotFound />;
  return (
    <article className="managed-page">
      <div className="page-heading">
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
      </div>
      {page.sections.map((s) => (
        <section key={s.id} className="managed-section">
          {s.title && <SectionHead title={s.title} />}{" "}
          {s.type === "text" && <p className="managed-body">{s.text}</p>}{" "}
          {s.type === "image" && (
            <figure>
              <Media src={s.image} alt={s.alt} />
              {s.text && <figcaption>{s.text}</figcaption>}
            </figure>
          )}{" "}
          {s.type === "gallery" && (
            <div className="project-gallery">
              {s.gallery.map((img, i) => (
                <Media key={i} src={img.src} alt={img.alt} />
              ))}
            </div>
          )}{" "}
          {s.type === "projects" && (
            <div className="project-grid">
              {draftContent?.projects
                .filter((p) => p.visible && s.projectIds.includes(p.id))
                .map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
            </div>
          )}
        </section>
      ))}
    </article>
  );
}
function App() {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [intro, setIntro] = useState(
    () =>
      window.location.pathname === "/" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const finishIntro = useCallback(() => setIntro(false), []);
  useEffect(() => {
    if (reduced) setIntro(false);
  }, [reduced]);
  useEffect(() => {
    if (draftContent) {
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute("content", draftContent.settings.description);
    }
  }, []);
  return (
    <BrowserRouter>
      <RouteEffects ready={!intro} reduced={reduced} />
      {intro && <OpeningIntro onComplete={finishIntro} />}
      {draftContent && (
        <div className="draft-preview-bar">
          <span>Draft preview · only visible in this browser</span>
          <a href="/admin">Back to dashboard</a>
          <a href="/?preview=off">Exit preview</a>
        </div>
      )}
      <div className="app-content" inert={intro}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="site-shell">
          <Header />
          <main id="main" tabIndex={-1}>
            <Routes>
              <Route path="/" element={<Home ready={!intro} />} />
              <Route path="/work" element={<Work />} />
              <Route path="/work/:slug" element={<ProjectPage />} />
              <Route path="/about" element={<About />} />
              <Route path="/speaking" element={<Speaking />} />
              <Route path="/:pageSlug" element={<ContentPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </BrowserRouter>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { createSeed, newSection, slugify, uid, validateDraft } from "./model";
import type {
  ContentDraft,
  ManagedProject,
  MediaAsset,
  Page,
  Section,
  Talk,
} from "./model";
import { readDraft, writeDraft } from "./storage";
const menu = [
  ["overview", "Overview", "◈"],
  ["projects", "Projects", "▦"],
  ["speaking", "Speaking", "◌"],
  ["pages", "Pages", "▤"],
  ["home", "Home page", "⌂"],
  ["about", "About", "◎"],
  ["media", "Media library", "▧"],
  ["settings", "Site settings", "☷"],
];
function Field({
  label,
  value,
  onChange,
  help,
  multiline = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          value={value}
          rows={4}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}{" "}
      {help && <small>{help}</small>}
    </label>
  );
}
function Toggle({
  label,
  checked,
  onChange,
  help,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  help?: string;
}) {
  return (
    <label className="toggle-field">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <strong>{label}</strong>
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}
function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  );
}
function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-symbol">＋</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
function move<T>(items: T[], i: number, dir: number) {
  const next = [...items];
  const other = i + dir;
  if (other < 0 || other >= items.length) return items;
  [next[i], next[other]] = [next[other], next[i]];
  return next;
}
async function imageAsset(file: File): Promise<MediaAsset> {
  if (
    !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)
  )
    throw Error("Choose a JPG, PNG, WebP or GIF image.");
  if (file.size > 15 * 1024 * 1024)
    throw Error("Choose an image smaller than 15 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(Error("This image could not be opened."));
      i.src = url;
    });
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 1800 / Math.max(img.width, img.height));
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      id: uid(),
      name: file.name,
      src: canvas.toDataURL("image/webp", 0.86),
      alt: "",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
function ImageField({
  label,
  src,
  alt,
  onChange,
  media,
  upload,
}: {
  label: string;
  src: string;
  alt: string;
  onChange: (src: string, alt: string) => void;
  media: MediaAsset[];
  upload: (f: File) => Promise<MediaAsset | undefined>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="image-field">
      <span className="field-label">{label}</span>
      <div className="image-input">
        {src ? (
          <img src={src} alt={alt || "Selected image"} />
        ) : (
          <div className="image-blank">No image selected</div>
        )}
        <div>
          <label className="studio-button secondary upload">
            {busy ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setBusy(true);
                const asset = await upload(f);
                if (asset) onChange(asset.src, asset.alt);
                setBusy(false);
                e.target.value = "";
              }}
            />
          </label>
          {media.length > 0 && (
            <select
              aria-label={`${label}: choose from library`}
              value=""
              onChange={(e) => {
                const a = media.find((m) => m.id === e.target.value);
                if (a) onChange(a.src, a.alt);
              }}
            >
              <option value="">Choose from library</option>
              {media.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}
          {src && (
            <button className="text-button" onClick={() => onChange("", alt)}>
              Remove image
            </button>
          )}
          <small>JPG, PNG or WebP. Images are resized for the preview.</small>
        </div>
      </div>
      <Field
        label="Image description"
        value={alt}
        onChange={(v) => onChange(src, v)}
        help="Describe what is shown for visitors using screen readers."
      />
    </div>
  );
}
function Rows({
  rows,
  onChange,
}: {
  rows: string[][];
  onChange: (v: string[][]) => void;
}) {
  return (
    <div className="repeat-list">
      {rows.map(([name, detail], i) => (
        <div className="repeat-row" key={i}>
          <input
            aria-label={`Entry ${i + 1} title`}
            placeholder="Title or organization"
            value={name}
            onChange={(e) =>
              onChange(
                rows.map((r, j) => (j === i ? [e.target.value, r[1]] : r)),
              )
            }
          />
          <input
            aria-label={`Entry ${i + 1} detail`}
            placeholder="Detail or year"
            value={detail}
            onChange={(e) =>
              onChange(
                rows.map((r, j) => (j === i ? [r[0], e.target.value] : r)),
              )
            }
          />
          <button
            aria-label={`Move entry ${i + 1} up`}
            disabled={i === 0}
            onClick={() => onChange(move(rows, i, -1))}
          >
            ↑
          </button>
          <button
            aria-label={`Remove entry ${i + 1}`}
            onClick={() => onChange(rows.filter((_, j) => i !== j))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        className="studio-button secondary"
        onClick={() => onChange([...rows, ["", ""]])}
      >
        Add entry
      </button>
    </div>
  );
}
export default function Dashboard() {
  const [draft, setDraft] = useState<ContentDraft>(createSeed),
    [loaded, setLoaded] = useState(false),
    [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("all"),
    [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(
      null,
    );
  const location = useLocation(),
    navigate = useNavigate();
  const parts = location.pathname.split("/");
  const area = parts[2] || "overview",
    id = parts[3];
  const current = useRef(draft);
  current.current = draft;
  useEffect(() => {
    let alive = true;
    readDraft()
      .then((d) => {
        if (alive && d) setDraft(d);
      })
      .catch(() => {
        if (alive)
          setError(
            "Browser storage is unavailable. You can edit and export a backup, but saving may not work.",
          );
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    setQuery("");
    setCategory("all");
    setNotice("");
    window.scrollTo(0, 0);
  }, [area]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  const change = (fn: (d: ContentDraft) => ContentDraft) => {
    setDraft((d) => fn(d));
    setDirty(true);
    setNotice("");
  };
  async function save() {
    setSaving(true);
    setError("");
    const snapshot = {
      ...current.current,
      updatedAt: new Date().toISOString(),
    };
    try {
      await writeDraft(snapshot);
      if (current.current === draft) {
        setDraft(snapshot);
        setDirty(false);
      }
      setNotice("Draft saved in this browser.");
      return true;
    } catch {
      setError(
        "Could not save this draft. Your changes are still here; export a backup before closing.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function preview() {
    const problems = validateDraft(current.current);
    if (problems.length) {
      setError(problems.join(" "));
      return;
    }
    if (await save()) {
      sessionStorage.setItem("abc-draft-preview", "1");
      window.location.assign("/?preview=draft");
    }
  }
  function exportDraft() {
    const blob = new Blob([JSON.stringify(current.current, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `abc-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Draft backup exported.");
  }
  async function upload(file: File) {
    try {
      const asset = await imageAsset(file);
      change((d) => ({ ...d, media: [asset, ...d.media] }));
      return asset;
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const updateProject = (project: ManagedProject) =>
    change((d) => ({
      ...d,
      projects: d.projects.map((p) => (p.id === project.id ? project : p)),
    }));
  const updateTalk = (talk: Talk) =>
    change((d) => ({
      ...d,
      talks: d.talks.map((t) => (t.id === talk.id ? talk : t)),
    }));
  const updatePage = (page: Page) =>
    change((d) => ({
      ...d,
      pages: d.pages.map((p) => (p.id === page.id ? page : p)),
    }));
  function addProject() {
    const p: ManagedProject = {
      id: uid(),
      slug: `new-project-${Date.now().toString(36)}`,
      title: "Untitled project",
      category: "art",
      format: "",
      visible: false,
      hero: false,
      featured: false,
      gallery: [],
    };
    change((d) => ({ ...d, projects: [...d.projects, p] }));
    navigate(`/admin/projects/${p.id}`);
  }
  function addTalk() {
    const t: Talk = {
      id: uid(),
      title: "Untitled engagement",
      location: "",
      date: "",
      url: "",
      featured: false,
      visible: false,
    };
    change((d) => ({ ...d, talks: [t, ...d.talks] }));
    navigate(`/admin/speaking/${t.id}`);
  }
  function addPage() {
    const p: Page = {
      id: uid(),
      title: "Untitled page",
      slug: `new-page-${Date.now().toString(36)}`,
      intro: "",
      visible: false,
      sections: [newSection("text")],
    };
    change((d) => ({ ...d, pages: [...d.pages, p] }));
    navigate(`/admin/pages/${p.id}`);
  }
  const imageProps = { media: draft.media, upload };
  const project = draft.projects.find((p) => p.id === id),
    talk = draft.talks.find((t) => t.id === id),
    page = draft.pages.find((p) => p.id === id);
  const missingImages = draft.projects.filter((p) => !p.image);
  const issues = validateDraft(draft);
  const selected = menu.find((m) => m[0] === area);
  let content: ReactNode;
  if (!loaded) content = <div className="empty">Opening your content…</div>;
  else if (area === "overview")
    content = (
      <>
        <div className="welcome">
          <div>
            <span className="eyebrow">YOUR WEBSITE, IN ONE PLACE</span>
            <h1>
              A little space for
              <br />
              your next big idea.
            </h1>
            <p>
              Keep your projects, stories and speaking engagements up to date.
              The design takes care of itself.
            </p>
            <button className="studio-button primary" onClick={addProject}>
              Add a project
            </button>
          </div>
          <div className="welcome-abacus" aria-hidden="true">
            <div>
              <i />
              <i />
              <i />
            </div>
            <div>
              <i />
              <i />
            </div>
            <div>
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className="stats">
          {[
            ["Projects", draft.projects.length, "projects"],
            ["Speaking engagements", draft.talks.length, "speaking"],
            ["Additional pages", draft.pages.length, "pages"],
            ["Images", draft.media.length, "media"],
          ].map(([label, count, path]) => (
            <Link to={`/admin/${path}`} className="stat" key={label}>
              <span>{label}</span>
              <strong>{count}</strong>
              <small>Manage content</small>
            </Link>
          ))}
        </div>
        <div className="overview-grid">
          <Panel
            title="Pick up where you left off"
            description="Your existing website content is already here."
          >
            {draft.projects.slice(0, 4).map((p) => (
              <Link
                className="recent-row"
                key={p.id}
                to={`/admin/projects/${p.id}`}
              >
                <span className={`category-square ${p.category}`} />
                <div>
                  <strong>{p.title}</strong>
                  <small>{p.category} · Project</small>
                </div>
                <span className="row-open">Edit</span>
              </Link>
            ))}
          </Panel>
          <Panel
            title="Before the next chapter"
            description="A few things to prepare before going live."
          >
            <div className="checklist">
              <p>
                <span className="check-number">{missingImages.length}</span>
                Projects waiting for a cover image
              </p>
              <p>
                <span className="check-number">{issues.length}</span>Content
                checks to review
              </p>
              <p>
                <span className="check-dot" />
                Admin sign-in and shared CMS storage are next
              </p>
            </div>
            <div className="soft-note">
              This is your dashboard preview. Saves stay in this browser;
              nothing is published to the live site.
            </div>
            <button className="text-button" onClick={exportDraft}>
              Export a draft backup
            </button>
          </Panel>
        </div>
      </>
    );
  else if (area === "projects" && !id) {
    const rows = draft.projects.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        p.title.toLowerCase().includes(query.toLowerCase()),
    );
    content = (
      <>
        <PageHeading
          title="Projects"
          text="A home for your work across art, biology and cognition."
          action={
            <button className="studio-button primary" onClick={addProject}>
              Add project
            </button>
          }
        />
        <div className="toolbar">
          <input
            aria-label="Search projects"
            placeholder="Search projects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="chips">
            {["all", "art", "biology", "cognition"].map((c) => (
              <button
                key={c}
                className={category === c ? "active" : ""}
                onClick={() => setCategory(c)}
              >
                {c === "all" ? "All projects" : c}
              </button>
            ))}
          </div>
        </div>
        <div className="project-cards">
          {rows.map((p) => (
            <Link
              to={`/admin/projects/${p.id}`}
              className="project-tile"
              key={p.id}
            >
              <div className={`tile-image ${p.category}`}>
                {p.image ? (
                  <img src={p.image} alt={p.imageAlt || ""} />
                ) : (
                  <span>Add a cover image</span>
                )}
                <span
                  className={`visibility-badge ${p.visible ? "visible" : ""}`}
                >
                  {p.visible ? "Visible" : "Hidden"}
                </span>
              </div>
              <div className="tile-copy">
                <small>
                  <i className={`category-square ${p.category}`} />
                  {p.category}
                </small>
                <h3>{p.title}</h3>
                <div className="tile-tags">
                  {p.hero && <span>Hero</span>}
                  {p.featured && <span>Highlights</span>}
                  <span className="edit-label">Edit project</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
        {!rows.length && (
          <Empty
            title="No projects found"
            text="Try another search or add your first project."
          />
        )}
      </>
    );
  } else if (area === "projects" && project) {
    const p = project;
    content = (
      <>
        <PageHeading
          title={p.title}
          text="Edit the content once. It updates everywhere this project appears."
          back="/admin/projects"
        />
        <div className="editor-grid">
          <div>
            <Panel title="Project details">
              <Field
                label="Project title"
                value={p.title}
                onChange={(v) => updateProject({ ...p, title: v })}
              />
              <div className="field-pair">
                <label className="field">
                  <span>Discipline</span>
                  <select
                    value={p.category}
                    onChange={(e) =>
                      updateProject({
                        ...p,
                        category: e.target.value as ManagedProject["category"],
                      })
                    }
                  >
                    <option value="art">Art</option>
                    <option value="biology">Biology</option>
                    <option value="cognition">Cognition</option>
                  </select>
                </label>
                <Field
                  label="Year or status"
                  value={p.year || ""}
                  onChange={(v) => updateProject({ ...p, year: v })}
                />
              </div>
              <Field
                label="Format"
                value={p.format}
                onChange={(v) => updateProject({ ...p, format: v })}
                help="For example: Film, VR experience, or Research residency."
              />
              <Field
                label="Short introduction"
                value={p.description || ""}
                multiline
                onChange={(v) => updateProject({ ...p, description: v })}
              />
              <Field
                label="Project story"
                value={p.body || ""}
                multiline
                onChange={(v) => updateProject({ ...p, body: v })}
              />
            </Panel>
            <Panel title="Images">
              <ImageField
                label="Cover image"
                src={p.image || ""}
                alt={p.imageAlt || ""}
                onChange={(image, imageAlt) =>
                  updateProject({ ...p, image, imageAlt })
                }
                {...imageProps}
              />
              <Gallery
                value={p.gallery || []}
                onChange={(gallery) => updateProject({ ...p, gallery })}
                {...imageProps}
              />
            </Panel>
          </div>
          <aside>
            <Panel title="Where it appears">
              <Toggle
                label="Visible on the website"
                checked={p.visible}
                onChange={(visible) => updateProject({ ...p, visible })}
                help="Hidden projects stay in the dashboard."
              />
              <Toggle
                label="Floating hero"
                checked={p.hero}
                onChange={(hero) => updateProject({ ...p, hero })}
                help="Select up to nine projects for the home page."
              />
              <Toggle
                label="Highlights"
                checked={!!p.featured}
                onChange={(featured) => updateProject({ ...p, featured })}
                help="Select up to three featured projects."
              />
            </Panel>
            <Panel title="Page address">
              <Field
                label="Project URL"
                value={p.slug}
                onChange={(slug) =>
                  updateProject({ ...p, slug: slugify(slug) })
                }
                help={`/work/${p.slug}`}
              />
              <small>
                Changing an existing URL will need a redirect before launch.
              </small>
            </Panel>
            <button
              className="danger-button"
              onClick={() =>
                setConfirm({
                  title: `Remove “${p.title}” from this draft?`,
                  run: () => {
                    change((d) => ({
                      ...d,
                      projects: d.projects.filter((x) => x.id !== p.id),
                    }));
                    navigate("/admin/projects");
                  },
                })
              }
            >
              Delete project
            </button>
          </aside>
        </div>
      </>
    );
  } else if (area === "speaking" && !id)
    content = (
      <>
        <PageHeading
          title="Speaking"
          text="Talks, panels and conversations. Your website count updates automatically."
          action={
            <button className="studio-button primary" onClick={addTalk}>
              Add engagement
            </button>
          }
        />
        <div className="toolbar">
          <input
            aria-label="Search engagements"
            placeholder="Search engagements…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span>{draft.talks.length} engagements</span>
        </div>
        <div className="content-table">
          <div className="table-head">
            <span>Engagement</span>
            <span>Location</span>
            <span>Visibility</span>
            <span>Order</span>
          </div>
          {draft.talks
            .filter((t) =>
              (t.title + " " + t.location)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((t) => {
              const i = draft.talks.indexOf(t);
              return (
                <div className="table-row" key={t.id}>
                  <Link to={`/admin/speaking/${t.id}`}>
                    <strong>{t.title}</strong>
                    {t.featured && <small>Featured on home</small>}
                  </Link>
                  <span>{t.location || "—"}</span>
                  <span>{t.visible ? "Visible" : "Hidden"}</span>
                  <span className="row-actions">
                    <button
                      aria-label={`Move ${t.title} up`}
                      disabled={!i}
                      onClick={() =>
                        change((d) => ({ ...d, talks: move(d.talks, i, -1) }))
                      }
                    >
                      ↑
                    </button>
                    <button
                      aria-label={`Move ${t.title} down`}
                      disabled={i === draft.talks.length - 1}
                      onClick={() =>
                        change((d) => ({ ...d, talks: move(d.talks, i, 1) }))
                      }
                    >
                      ↓
                    </button>
                  </span>
                </div>
              );
            })}
        </div>
      </>
    );
  else if (area === "speaking" && talk)
    content = (
      <>
        <PageHeading
          title={talk.title}
          text="Keep the details concise and easy to browse."
          back="/admin/speaking"
        />
        <div className="editor-grid">
          <Panel title="Engagement details">
            <Field
              label="Title or event"
              value={talk.title}
              onChange={(title) => updateTalk({ ...talk, title })}
            />
            <Field
              label="Location"
              value={talk.location}
              onChange={(location) => updateTalk({ ...talk, location })}
            />
            <Field
              label="Date"
              type="date"
              value={talk.date}
              onChange={(date) => updateTalk({ ...talk, date })}
            />
            <Field
              label="Event or recording link"
              value={talk.url}
              onChange={(url) => updateTalk({ ...talk, url })}
              help="Optional. Use the complete https:// link."
            />
          </Panel>
          <aside>
            <Panel title="Visibility">
              <Toggle
                label="Visible on the website"
                checked={talk.visible}
                onChange={(visible) => updateTalk({ ...talk, visible })}
              />
              <Toggle
                label="Feature on home page"
                checked={talk.featured}
                onChange={(featured) => updateTalk({ ...talk, featured })}
              />
            </Panel>
            <button
              className="danger-button"
              onClick={() =>
                setConfirm({
                  title: "Delete this engagement from the draft?",
                  run: () => {
                    change((d) => ({
                      ...d,
                      talks: d.talks.filter((t) => t.id !== talk.id),
                    }));
                    navigate("/admin/speaking");
                  },
                })
              }
            >
              Delete engagement
            </button>
          </aside>
        </div>
      </>
    );
  else if (area === "pages" && !id)
    content = (
      <>
        <PageHeading
          title="Pages"
          text="Add a new story using sections that already fit your website."
          action={
            <button className="studio-button primary" onClick={addPage}>
              Add page
            </button>
          }
        />
        <div className="built-in-pages">
          {[
            ["Home", "home"],
            ["About", "about"],
            ["Work", "projects"],
            ["Speaking", "speaking"],
          ].map(([label, path]) => (
            <Link key={path} to={`/admin/${path}`}>
              <span>Built-in page</span>
              <strong>{label}</strong>
              <small>Edit content</small>
            </Link>
          ))}
        </div>
        <Panel title="Additional pages">
          {draft.pages.length ? (
            draft.pages.map((p) => (
              <Link
                className="recent-row"
                key={p.id}
                to={`/admin/pages/${p.id}`}
              >
                <div>
                  <strong>{p.title}</strong>
                  <small>/{p.slug}</small>
                </div>
                <span className="row-open">
                  {p.visible ? "Visible" : "Hidden"}
                </span>
              </Link>
            ))
          ) : (
            <Empty
              title="Room for something new"
              text="Create a page for a collaboration, exhibition or new chapter. Your existing design comes with it."
            >
              <button className="studio-button secondary" onClick={addPage}>
                Create a page
              </button>
            </Empty>
          )}
        </Panel>
      </>
    );
  else if (area === "pages" && page) {
    const p = page;
    const blockUpdate = (s: Section) =>
      updatePage({
        ...p,
        sections: p.sections.map((x) => (x.id === s.id ? s : x)),
      });
    content = (
      <>
        <PageHeading
          title={p.title}
          text="Build with approved sections. Typography and spacing are handled for you."
          back="/admin/pages"
        />
        <div className="editor-grid">
          <div>
            <Panel title="Page introduction">
              <Field
                label="Page title"
                value={p.title}
                onChange={(title) => updatePage({ ...p, title })}
              />
              <Field
                label="Introduction"
                value={p.intro}
                multiline
                onChange={(intro) => updatePage({ ...p, intro })}
              />
            </Panel>
            {p.sections.map((s, i) => (
              <Panel
                key={s.id}
                title={`${i + 1}. ${s.type === "projects" ? "Selected projects" : s.type === "gallery" ? "Image gallery" : s.type === "image" ? "Image with caption" : "Text section"}`}
              >
                <div className="block-actions">
                  <button
                    disabled={!i}
                    onClick={() =>
                      updatePage({ ...p, sections: move(p.sections, i, -1) })
                    }
                  >
                    Move up
                  </button>
                  <button
                    disabled={i === p.sections.length - 1}
                    onClick={() =>
                      updatePage({ ...p, sections: move(p.sections, i, 1) })
                    }
                  >
                    Move down
                  </button>
                  <button
                    onClick={() =>
                      updatePage({
                        ...p,
                        sections: p.sections.filter((x) => x.id !== s.id),
                      })
                    }
                  >
                    Remove section
                  </button>
                </div>
                <Field
                  label="Section heading"
                  value={s.title}
                  onChange={(title) => blockUpdate({ ...s, title })}
                />
                {s.type === "text" && (
                  <Field
                    label="Text"
                    multiline
                    value={s.text}
                    onChange={(text) => blockUpdate({ ...s, text })}
                  />
                )}{" "}
                {s.type === "image" && (
                  <>
                    <ImageField
                      label="Image"
                      src={s.image}
                      alt={s.alt}
                      onChange={(image, alt) =>
                        blockUpdate({ ...s, image, alt })
                      }
                      {...imageProps}
                    />
                    <Field
                      label="Caption"
                      value={s.text}
                      onChange={(text) => blockUpdate({ ...s, text })}
                    />
                  </>
                )}
                {s.type === "gallery" && (
                  <Gallery
                    value={s.gallery}
                    onChange={(gallery) => blockUpdate({ ...s, gallery })}
                    {...imageProps}
                  />
                )}{" "}
                {s.type === "projects" &&
                  draft.projects.map((project) => (
                    <Toggle
                      key={project.id}
                      label={project.title}
                      checked={s.projectIds.includes(project.id)}
                      onChange={(yes) =>
                        blockUpdate({
                          ...s,
                          projectIds: yes
                            ? [...s.projectIds, project.id]
                            : s.projectIds.filter((x) => x !== project.id),
                        })
                      }
                    />
                  ))}
              </Panel>
            ))}
            <div className="add-section">
              <h3>Add a section</h3>
              {(["text", "image", "gallery", "projects"] as const).map(
                (type) => (
                  <button
                    className="studio-button secondary"
                    key={type}
                    onClick={() =>
                      updatePage({
                        ...p,
                        sections: [...p.sections, newSection(type)],
                      })
                    }
                  >
                    {type === "text"
                      ? "Text"
                      : type === "image"
                        ? "Image + caption"
                        : type === "gallery"
                          ? "Gallery"
                          : "Projects"}
                  </button>
                ),
              )}
            </div>
          </div>
          <aside>
            <Panel title="Page settings">
              <Toggle
                label="Visible on the website"
                checked={p.visible}
                onChange={(visible) => updatePage({ ...p, visible })}
              />
              <Field
                label="Page URL"
                value={p.slug}
                onChange={(slug) => updatePage({ ...p, slug: slugify(slug) })}
                help={`/${p.slug}`}
              />
              <p className="hint">
                Add this page to your navigation in Site settings when it is
                ready.
              </p>
            </Panel>
            <button
              className="danger-button"
              onClick={() =>
                setConfirm({
                  title: "Delete this page from the draft?",
                  run: () => {
                    change((d) => ({
                      ...d,
                      pages: d.pages.filter((x) => x.id !== p.id),
                    }));
                    navigate("/admin/pages");
                  },
                })
              }
            >
              Delete page
            </button>
          </aside>
        </div>
      </>
    );
  } else if (area === "home")
    content = (
      <>
        <PageHeading
          title="Home page"
          text="Curate the first impression. The floating field keeps its existing design."
        />
        <div className="editor-grid">
          <div>
            <Panel title="Introduction">
              <Field
                label="Heading"
                value={draft.home.heading}
                multiline
                onChange={(heading) =>
                  change((d) => ({ ...d, home: { ...d.home, heading } }))
                }
              />
              <Field
                label="Introduction"
                value={draft.home.intro}
                multiline
                onChange={(intro) =>
                  change((d) => ({ ...d, home: { ...d.home, intro } }))
                }
              />
              <Field
                label="Current work"
                value={draft.home.note}
                multiline
                onChange={(note) =>
                  change((d) => ({ ...d, home: { ...d.home, note } }))
                }
              />
            </Panel>
            <Panel
              title="Floating hero"
              description={`${draft.projects.filter((p) => p.hero && p.visible).length} of 9 project spaces selected. The speaking card is included automatically.`}
            >
              {draft.projects.map((p) => (
                <Toggle
                  key={p.id}
                  label={p.title}
                  checked={p.hero}
                  onChange={(hero) => updateProject({ ...p, hero })}
                  help={
                    !p.visible
                      ? "Hidden — turn on visibility in Projects to show this item."
                      : undefined
                  }
                />
              ))}
            </Panel>
          </div>
          <aside>
            <Panel
              title="Highlights"
              description="Choose up to three projects."
            >
              {draft.projects.map((p) => (
                <Toggle
                  key={p.id}
                  label={p.title}
                  checked={!!p.featured}
                  onChange={(featured) => updateProject({ ...p, featured })}
                />
              ))}
            </Panel>
            <div className="soft-note">
              The hero name, category colors and animation are part of the
              design. New content automatically uses the same styling.
            </div>
          </aside>
        </div>
      </>
    );
  else if (area === "about")
    content = (
      <>
        <PageHeading
          title="About"
          text="Your story, portrait and professional record."
        />
        <div className="editor-grid">
          <div>
            <Panel title="Biography">
              <Field
                label="Introduction"
                value={draft.biography.intro}
                multiline
                onChange={(intro) =>
                  change((d) => ({
                    ...d,
                    biography: { ...d.biography, intro },
                  }))
                }
              />
              <Field
                label="Full biography"
                value={draft.biography.detail}
                multiline
                onChange={(detail) =>
                  change((d) => ({
                    ...d,
                    biography: { ...d.biography, detail },
                  }))
                }
              />
            </Panel>
            {(["fellowships", "experience", "press"] as const).map((key) => (
              <Panel
                key={key}
                title={
                  key === "fellowships"
                    ? "Fellowships & residencies"
                    : key === "experience"
                      ? "Experience"
                      : "Press"
                }
              >
                <Rows
                  rows={draft[key]}
                  onChange={(rows) => change((d) => ({ ...d, [key]: rows }))}
                />
              </Panel>
            ))}
          </div>
          <Panel title="Portrait">
            <ImageField
              label="Portrait image"
              src={draft.biography.portrait}
              alt={
                draft.biography.portraitAlt ?? "Portrait of Ash Baccus-Clark"
              }
              onChange={(portrait, portraitAlt) =>
                change((d) => ({
                  ...d,
                  biography: { ...d.biography, portrait, portraitAlt },
                }))
              }
              {...imageProps}
            />
          </Panel>
        </div>
      </>
    );
  else if (area === "media")
    content = (
      <>
        <PageHeading
          title="Media library"
          text="Upload once, then reuse images across your projects and pages."
          action={
            <label className="studio-button primary upload">
              Upload image
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) await upload(file);
                  e.target.value = "";
                }}
              />
            </label>
          }
        />
        {draft.media.length ? (
          <div className="media-grid">
            {draft.media.map((m) => (
              <div className="media-tile" key={m.id}>
                <img src={m.src} alt={m.alt || m.name} />
                <div>
                  <strong>{m.name}</strong>
                  <Field
                    label="Default image description"
                    value={m.alt}
                    onChange={(alt) =>
                      change((d) => ({
                        ...d,
                        media: d.media.map((x) =>
                          x.id === m.id ? { ...x, alt } : x,
                        ),
                      }))
                    }
                  />
                  <small>
                    Used when this image is selected again. Existing captions
                    stay unchanged.
                  </small>
                  <button
                    className="text-button"
                    onClick={() =>
                      setConfirm({
                        title:
                          "Remove this image from the library? Existing placements will be kept.",
                        run: () =>
                          change((d) => ({
                            ...d,
                            media: d.media.filter((x) => x.id !== m.id),
                          })),
                      })
                    }
                  >
                    Remove from library
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="Your images will live here"
            text="Upload a portrait or project image to get started. Existing placeholders are ready to be replaced."
          />
        )}
      </>
    );
  else if (area === "settings")
    content = (
      <>
        <PageHeading
          title="Site settings"
          text="Contact details, links and navigation, all in one place."
        />
        <div className="editor-grid">
          <div>
            <Panel title="Contact & social links">
              {(
                [
                  ["email", "Contact email"],
                  ["instagram", "Instagram URL"],
                  ["linkedin", "LinkedIn URL"],
                  ["representation", "Representation"],
                  ["headerBio", "Header introduction"],
                  ["description", "Search description"],
                ] as const
              ).map(([key, label]) => (
                <Field
                  key={key}
                  label={label}
                  value={draft.settings[key]}
                  onChange={(value) =>
                    change((d) => ({
                      ...d,
                      settings: { ...d.settings, [key]: value },
                    }))
                  }
                  multiline={key === "description"}
                />
              ))}
            </Panel>
            <Panel
              title="Navigation"
              description="Reorder links or add a published page. The menu keeps its existing styling."
            >
              {draft.settings.navigation.map((n, i) => (
                <div className="nav-editor" key={n.id}>
                  <div className="field-pair">
                    <Field
                      label="Link label"
                      value={n.label}
                      onChange={(label) =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: d.settings.navigation.map((x) =>
                              x.id === n.id ? { ...x, label } : x,
                            ),
                          },
                        }))
                      }
                    />
                    <Field
                      label="Destination"
                      value={n.href}
                      onChange={(href) =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: d.settings.navigation.map((x) =>
                              x.id === n.id ? { ...x, href } : x,
                            ),
                          },
                        }))
                      }
                      help="/about or https://example.com"
                    />
                  </div>
                  <div className="nav-controls">
                    <Toggle
                      label="Show in navigation"
                      checked={n.visible}
                      onChange={(visible) =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: d.settings.navigation.map((x) =>
                              x.id === n.id ? { ...x, visible } : x,
                            ),
                          },
                        }))
                      }
                    />
                    <button
                      disabled={!i}
                      onClick={() =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: move(d.settings.navigation, i, -1),
                          },
                        }))
                      }
                    >
                      ↑
                    </button>
                    <button
                      disabled={i === draft.settings.navigation.length - 1}
                      onClick={() =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: move(d.settings.navigation, i, 1),
                          },
                        }))
                      }
                    >
                      ↓
                    </button>
                    <button
                      onClick={() =>
                        change((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            navigation: d.settings.navigation.filter(
                              (x) => x.id !== n.id,
                            ),
                          },
                        }))
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <button
                className="studio-button secondary"
                onClick={() =>
                  change((d) => ({
                    ...d,
                    settings: {
                      ...d.settings,
                      navigation: [
                        ...d.settings.navigation,
                        {
                          id: uid(),
                          label: "New link",
                          href: "/",
                          visible: false,
                        },
                      ],
                    },
                  }))
                }
              >
                Add navigation link
              </button>
            </Panel>
          </div>
          <aside>
            <Panel title="Draft backup">
              <p>Save a portable copy of your content and uploaded images.</p>
              <button className="studio-button secondary" onClick={exportDraft}>
                Export backup
              </button>
            </Panel>
            <Panel title="Start fresh">
              <p>
                Replace this browser draft with the original website content.
              </p>
              <button
                className="danger-button"
                onClick={() =>
                  setConfirm({
                    title:
                      "Reset all draft content? Export a backup first if you want to keep your changes.",
                    run: () => {
                      setDraft(createSeed());
                      setDirty(true);
                    },
                  })
                }
              >
                Reset draft
              </button>
            </Panel>
          </aside>
        </div>
      </>
    );
  else
    content = (
      <Empty
        title="Content not found"
        text="This item may have been removed from the draft."
      >
        <Link to="/admin" className="studio-button secondary">
          Back to overview
        </Link>
      </Empty>
    );
  return (
    <div className="studio">
      <a className="studio-skip" href="#studio-main">
        Skip to editor
      </a>
      <aside className="sidebar">
        <Link to="/admin" className="studio-brand">
          <span className="studio-dots">
            <i />
            <i />
            <i />
          </span>
          <span>
            abc<span>CONTENT STUDIO</span>
          </span>
        </Link>
        <span className="sidebar-caption">WORKSPACE</span>
        <nav aria-label="Dashboard navigation">
          {menu.map(([key, label, icon]) => (
            <NavLink
              key={key}
              to={key === "overview" ? "/admin" : `/admin/${key}`}
              end={key === "overview"}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="avatar">AB</span>
          <div>
            <strong>Ash Baccus-Clark</strong>
            <small>Website workspace</small>
          </div>
        </div>
      </aside>
      <div className="studio-workspace">
        <header className="studio-topbar">
          <div className="breadcrumb">
            Content studio <span>/</span> {selected?.[1] || "Editor"}
          </div>
          <div className="top-actions">
            <span
              className={`save-status ${dirty ? "unsaved" : ""}`}
              role="status"
            >
              {saving
                ? "Saving…"
                : dirty
                  ? "Unsaved changes"
                  : draft.updatedAt
                    ? "Draft saved"
                    : "Ready to edit"}
            </span>
            <button
              className="studio-button secondary"
              disabled={!loaded || saving}
              onClick={() => void save()}
            >
              Save draft
            </button>
            <button
              className="studio-button primary"
              disabled={!loaded || saving}
              onClick={() => void preview()}
            >
              Preview website
            </button>
          </div>
        </header>
        <div className="draft-banner">
          <span className="preview-badge">PREVIEW WORKSPACE</span>
          <span>
            Edits are saved in this browser. Your public website is unchanged.
          </span>
          <a href="/?preview=off" target="_blank" rel="noreferrer">
            View original site
          </a>
        </div>
        <main id="studio-main" className="studio-main">
          {error && (
            <div className="message error" role="alert">
              <span>{error}</span>
              <button aria-label="Dismiss error" onClick={() => setError("")}>
                ×
              </button>
            </div>
          )}
          {notice && (
            <div className="message success" role="status">
              {notice}
            </div>
          )}
          {content}
        </main>
      </div>
      {confirm && (
        <div
          className="modal-backdrop"
          onKeyDown={(e) => {
            if (e.key === "Escape") setConfirm(null);
            if (e.key === "Tab") {
              const buttons =
                e.currentTarget.querySelectorAll<HTMLButtonElement>("button");
              const next = e.shiftKey
                ? buttons[buttons.length - 1]
                : buttons[0];
              if (
                (e.shiftKey && document.activeElement === buttons[0]) ||
                (!e.shiftKey &&
                  document.activeElement === buttons[buttons.length - 1])
              ) {
                e.preventDefault();
                next.focus();
              }
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="confirm-dialog"
          >
            <h2 id="confirm-title">{confirm.title}</h2>
            <p>This affects your browser draft only.</p>
            <div>
              <button
                autoFocus
                className="studio-button secondary"
                onClick={() => setConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="studio-button primary"
                onClick={() => {
                  confirm.run();
                  setConfirm(null);
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function PageHeading({
  title,
  text,
  action,
  back,
}: {
  title: string;
  text: string;
  action?: ReactNode;
  back?: string;
}) {
  return (
    <div className="page-heading-studio">
      <div>
        {back && (
          <Link className="back-link" to={back}>
            Back to list
          </Link>
        )}
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}
function Gallery({
  value,
  onChange,
  media,
  upload,
}: {
  value: { src: string; alt: string }[];
  onChange: (v: { src: string; alt: string }[]) => void;
  media: MediaAsset[];
  upload: (f: File) => Promise<MediaAsset | undefined>;
}) {
  return (
    <div className="gallery-editor">
      <h3>Gallery</h3>
      {value.map((image, i) => (
        <div key={i} className="gallery-item">
          <ImageField
            label={`Gallery image ${i + 1}`}
            src={image.src}
            alt={image.alt}
            onChange={(src, alt) =>
              onChange(value.map((v, j) => (i === j ? { src, alt } : v)))
            }
            media={media}
            upload={upload}
          />
          <div className="block-actions">
            <button disabled={!i} onClick={() => onChange(move(value, i, -1))}>
              Move up
            </button>
            <button onClick={() => onChange(value.filter((_, j) => i !== j))}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <button
        className="studio-button secondary"
        onClick={() => onChange([...value, { src: "", alt: "" }])}
      >
        Add gallery image
      </button>
    </div>
  );
}

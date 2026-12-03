import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ErrorInfo, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { projects, talks } from "../content";
import type { Category, Filter } from "../content";
import { makeLayout, exchangeNeighbours } from "./scatter-layout";
import { useMediaQuery } from "./motion";

const SpatialScene = lazy(() => import("./SpatialScene"));
export interface FloatingItem {
  id: string;
  title: string;
  category: Category;
  summary: string;
  href: string;
  image?: string;
  imageAlt?: string;
  action: string;
}
export const floatingItems: FloatingItem[] = [
  ...projects.map((project) => ({
    id: project.slug,
    title: project.title,
    category: project.category,
    summary: project.description || project.format,
    href: `/work/${project.slug}`,
    image: project.image,
    imageAlt: project.imageAlt,
    action: ["zero-to-start", "hyphen-labs", "rlabs-residency"].includes(
      project.slug,
    )
      ? "About"
      : "Open project",
  })),
  {
    id: "speaking",
    title: `${talks.length} talks`,
    category: "cognition",
    summary:
      "Lectures on technology, identity, neuroscience and systems of belief.",
    href: "/speaking",
    action: "Speaking",
  },
];

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Keep all projects usable when WebGL is unavailable. */
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export interface CardProps {
  item: FloatingItem;
  selected: boolean;
  dimmed: boolean;
  subdued: boolean;
  onActivate: (id: string) => void;
  onRelease: () => void;
  onDismiss: () => void;
  onFilter: (category: Category) => void;
  onNavigate: (href: string) => void;
  touch?: boolean;
}

export function FloatingCard({
  item,
  selected,
  dimmed,
  subdued,
  onActivate,
  onRelease,
  onDismiss,
  onFilter,
  onNavigate,
  touch = false,
}: CardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => setImageFailed(false), [item.image]);
  return (
    <div
      ref={root}
      className={`floating-card ${selected ? "is-selected" : ""} ${dimmed ? "is-filtered" : ""} ${subdued ? "is-subdued" : ""}`}
      aria-hidden={dimmed || undefined}
      onPointerEnter={(event) => {
        if (!touch && event.pointerType === "mouse") onActivate(item.id);
      }}
      onPointerLeave={(event) => {
        if (
          !touch &&
          event.pointerType === "mouse" &&
          !root.current?.contains(document.activeElement)
        )
          onRelease();
      }}
      onFocus={() => {
        if (!touch) onActivate(item.id);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          onRelease();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onDismiss();
        }
      }}
    >
      <button
        className={`floating-tag ${item.category}`}
        aria-label={`Filter ${item.category} projects`}
        tabIndex={dimmed ? -1 : 0}
        onClick={() => onFilter(item.category)}
      />
      <button
        className="floating-trigger"
        aria-expanded={selected}
        aria-controls={`details-${item.id}`}
        tabIndex={dimmed ? -1 : 0}
        onClick={() => (selected && touch ? onDismiss() : onActivate(item.id))}
      >
        <div className="floating-image">
          {item.image && !imageFailed && (
            <img
              src={item.image}
              alt={item.imageAlt || item.title}
              onError={() => setImageFailed(true)}
              loading="lazy"
            />
          )}
        </div>
        <span className="floating-title">{item.title}</span>
      </button>
      <div
        id={`details-${item.id}`}
        className="floating-details"
        aria-hidden={!selected}
        inert={!selected}
      >
        <p>{item.summary}</p>
        <a
          href={item.href}
          tabIndex={selected && !dimmed ? 0 : -1}
          onClick={(event) => {
            if (
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              event.preventDefault();
              onNavigate(item.href);
            }
          }}
        >
          {item.category}
          <span aria-hidden="true"> · </span>
          {item.action}
        </a>
      </div>
    </div>
  );
}

export default function FloatingProjects({
  filter,
  onFilter,
  ready,
}: {
  filter: Filter;
  onFilter: (category: Category) => void;
  ready: boolean;
}) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const desktop = useMediaQuery(
    "(min-width: 800px) and (hover: hover) and (pointer: fine)",
  );
  const [webgl] = useState(() => {
    try {
      return !!document.createElement("canvas").getContext("webgl2");
    } catch {
      return false;
    }
  });
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [layout, setLayout] = useState(makeLayout);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(!document.hidden);
  const stage = useRef<HTMLDivElement>(null);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const timer = useRef<number | undefined>(undefined);
  const navigate = useNavigate();
  const activate = useCallback((id: string) => {
    window.clearTimeout(timer.current);
    setActive(id);
  }, []);
  const release = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(null), 180);
  }, []);
  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    setActive(null);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => dismiss(), [filter, dismiss]);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "100px" },
    );
    observer.observe(stage.current);
    const visibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const running = ready && !paused && !reduced && visible && pageVisible;
  useEffect(() => {
    if (!running || !desktop || active || filter !== "all") return;
    const id = window.setInterval(
      () => setLayout((current) => exchangeNeighbours(current)),
      24000,
    );
    return () => window.clearInterval(id);
  }, [running, desktop, active, filter]);
  const propsFor = (item: FloatingItem): CardProps => ({
    item,
    selected: active === item.id,
    dimmed: filter !== "all" && filter !== item.category,
    subdued: active !== null && active !== item.id,
    onActivate: activate,
    onRelease: release,
    onDismiss: dismiss,
    onFilter,
    onNavigate: (href) => navigate(href),
    touch: !desktop,
  });
  const flat = (
    <div className={`floating-flat ${!running ? "motion-paused" : ""}`}>
      {floatingItems.map((item, index) => (
        <div
          key={item.id}
          className="flat-position"
          style={
            {
              "--float-delay": `${index * -0.7}s`,
              "--float-duration": `${8 + (index % 4)}s`,
            } as CSSProperties
          }
        >
          <FloatingCard {...propsFor(item)} />
        </div>
      ))}
    </div>
  );
  return (
    <div className="floating-projects">
      <div
        ref={stage}
        className={`floating-stage ${desktop && !reduced && webgl ? "spatial-stage" : "flat-stage"} ${ready ? "is-ready" : ""}`}
        aria-label="Projects across art, biology, and cognition"
      >
        {desktop && !reduced && webgl ? (
          <SceneBoundary fallback={flat}>
            <Suspense fallback={flat}>
              <div className="spatial-overlay">
                {floatingItems.map((item) => (
                  <div
                    key={item.id}
                    className="spatial-card-position"
                    ref={(element) => {
                      if (element) elements.current.set(item.id, element);
                      else elements.current.delete(item.id);
                    }}
                  >
                    <FloatingCard {...propsFor(item)} />
                  </div>
                ))}
              </div>
              <SpatialScene
                elements={elements.current}
                layout={layout}
                active={active}
                running={running}
                filter={filter}
                cardProps={propsFor}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          flat
        )}
      </div>
      <div className="floating-caption">
        <p>
          Every dot is a project. Filter by colour.{" "}
          {desktop ? "Hover to explore." : "Tap a card to explore."}
        </p>
        {!reduced && (
          <button
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? "Resume motion" : "Pause motion"}
          </button>
        )}
      </div>
      <span className="sr-only" role="status">
        {
          floatingItems.filter(
            (item) => filter === "all" || item.category === filter,
          ).length
        }{" "}
        items shown.
      </span>
    </div>
  );
}

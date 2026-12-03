import { useEffect, useState } from "react";

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export function AbacusName({
  play = true,
  words = false,
}: {
  play?: boolean;
  words?: boolean;
}) {
  if (words)
    return (
      <span
        className={`hero-name-words ${play ? "is-playing" : ""}`}
        aria-label="ash baccus-clark"
      >
        <span aria-hidden="true">ash</span>{" "}
        <span aria-hidden="true">baccus-</span>
        <span aria-hidden="true">clark</span>
      </span>
    );
  return (
    <span
      className={`abacus-name ${play ? "is-playing" : ""}`}
      aria-label="ash baccus-clark"
    >
      <span className="name-word" aria-hidden="true">
        <span className="name-initial">a</span>
        <span className="name-tail">
          <span>sh</span>
        </span>
      </span>
      <span className="name-word" aria-hidden="true">
        <span className="name-initial">b</span>
        <span className="name-tail">
          <span>accus-</span>
        </span>
      </span>
      <span className="name-word" aria-hidden="true">
        <span className="name-initial">c</span>
        <span className="name-tail">
          <span>lark</span>
        </span>
      </span>
    </span>
  );
}

export function OpeningIntro({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(onComplete, 4100);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previous;
    };
  }, [onComplete]);
  return (
    <div
      className="opening-intro"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Ash Baccus-Clark"
    >
      <div className="opening-composition">
        <div className="opening-rail" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="opening-name">
          <AbacusName />
        </div>
        <p className="opening-caption">art, biology, cognition</p>
      </div>
      <button className="intro-skip" onClick={onComplete}>
        Skip intro
      </button>
    </div>
  );
}

/** Reveal sections once, without trapping keyboard focus in an invisible region. */
export function useScrollReveals(
  pathname: string,
  ready: boolean,
  reduced: boolean,
) {
  useEffect(() => {
    if (!ready || reduced) return;
    const sections = document.querySelectorAll<HTMLElement>(
      ".home-speaking, .intro-grid, .highlights, .home-about, .record, .talks, .footer, .page-heading, .project-story, .project-gallery, .project-credits, .next-project, .work-results, .bead-system, .about-intro",
    );
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.05, rootMargin: "0px 0px -24px 0px" },
    );
    const showFocused = (event: FocusEvent) => {
      (event.target as Element)
        ?.closest(".scroll-reveal")
        ?.classList.add("is-revealed");
    };
    sections.forEach((section) => {
      section.classList.add("scroll-reveal");
      observer.observe(section);
    });
    document.addEventListener("focusin", showFocused);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", showFocused);
      sections.forEach((section) =>
        section.classList.remove("scroll-reveal", "is-revealed"),
      );
    };
  }, [pathname, ready, reduced]);
}

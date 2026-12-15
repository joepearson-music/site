import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import About from "../../pages/About";
import { RevealMotion } from "../../pages/components/Reveal";
import Home from "../../pages/Home";
import { designSystemPath, drawTextures } from "./graphics";
import "./Redesign.css";

const previewPath = "/backstage/redesign";

const pages = {
  home: { title: "Lust for Life", path: "/", topic: "music" },
  about: { title: "About Me", path: "/about", topic: "performance" },
} as const;

type Page = keyof typeof pages;
type Graphics = Awaited<ReturnType<typeof drawTextures>>;

export default function Redesign({ page }: { page: Page }) {
  const [graphics, setGraphics] = useState<Partial<Record<Page, Graphics>>>({});
  const current = graphics[page];

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.append(robots);
    return () => robots.remove();
  }, []);

  useEffect(() => {
    document.title = `${page === "home" ? "Home" : "About"} · Backstage | Joe Pearson`;
    window.scrollTo(0, 0);
  }, [page]);

  useEffect(() => {
    if (current) return;
    let active = true;
    drawTextures(pages[page])
      .then((result) => {
        if (active) setGraphics((previous) => ({ ...previous, [page]: result }));
      })
      .catch(() => {
        // The paper, typography and media remain usable when canvas is unavailable.
      });
    return () => { active = false; };
  }, [current, page]);

  return (
    <div
      className={`redesign redesign--${page}`}
      style={current?.style as React.CSSProperties | undefined}
      data-graphic-grammar={current?.record}
    >
      <a className="redesign-skip" href="#redesign-content">Skip to content</a>
      <header className="redesign-header">
        <div className="redesign-grid">
          <div className="redesign-masthead">
            <Link to={previewPath} className="redesign-wordmark">joepearson.music</Link>
            <nav aria-label="Main navigation">
              <Link to={previewPath} aria-current={page === "home" ? "page" : undefined}>Home</Link>
              <Link to={`${previewPath}/about`} aria-current={page === "about" ? "page" : undefined}>About</Link>
              <Link to="/resume">Resume</Link>
            </nav>
          </div>
        </div>
      </header>

      <main id="redesign-content" className="redesign-main redesign-grid" tabIndex={-1}>
        <RevealMotion.Provider value={false}>
          {page === "home" ? <Home redesign /> : <About redesign />}
        </RevealMotion.Provider>
      </main>

      <footer className="redesign-footer redesign-grid">
        <nav aria-label="Backstage links">
          <a href="/backstage">Backstage</a>
          <a href={designSystemPath}>Graphic Grammar 01</a>
        </nav>
      </footer>
    </div>
  );
}

import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import About from "../../pages/About";
import { RevealMotion } from "../../pages/components/Reveal";
import Home from "../../pages/Home";
import { designSystemPath, prepareMargins } from "./graphics";
import "./Redesign.css";

const previewPath = "/backstage/redesign";

const pages = {
  home: { title: "Lust for Life", path: "/", topic: "music" },
  about: { title: "About Me", path: "/about", topic: "performance" },
} as const;

type Page = keyof typeof pages;

export default function Redesign({ page }: { page: Page }) {
  const artwork = useRef<HTMLDivElement>(null);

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
    let active = true;
    let cleanup: (() => void) | undefined;
    prepareMargins(pages[page])
      .then(mount => {
        if (active && artwork.current) cleanup = mount(artwork.current);
      })
      .catch(() => {
        // The paper, typography and media remain usable when canvas is unavailable.
      });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [page]);

  return (
    <div className={`redesign redesign--${page}`}>
      <div className="redesign-art" ref={artwork} aria-hidden="true">
        <div data-side="left" />
        <div data-side="right" />
      </div>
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

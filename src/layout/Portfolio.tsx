import React, { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import About from "../pages/About";
import Home from "../pages/Home";
import Resume from "../pages/Resume";
import { prepareMargins } from "./graphics";
import "./Portfolio.css";

export const portfolioPages = [
  { path: "/", label: "Home", title: "Lust for Life", topic: "music", Content: Home },
  { path: "/about", label: "About", title: "About Me", topic: "performance", Content: About },
  { path: "/resume", label: "Resume", title: "Current Resume", topic: "education", Content: Resume },
] as const;

type Page = typeof portfolioPages[number];

type Props = { page: Page; prepareArt?: typeof prepareMargins };

export default function Portfolio({ page, prepareArt = prepareMargins }: Props) {
  const artwork = useRef<HTMLDivElement>(null);
  const { Content, label, path } = page;

  useEffect(() => {
    document.title = path === "/" ? "Joe Pearson" : `${label} | Joe Pearson`;
    window.scrollTo(0, 0);
  }, [label, path]);

  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;
    prepareArt(page)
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
  }, [page, prepareArt]);

  return (
    <div className={`portfolio portfolio--${label.toLowerCase()}`}>
      <div className="portfolio-art" ref={artwork} aria-hidden="true">
        <div data-side="left" />
        <div data-side="right" />
      </div>
      <a className="portfolio-skip" href="#portfolio-content">Skip to content</a>
      <header className="portfolio-header portfolio-grid">
        <nav aria-label="Main navigation">
          {portfolioPages.map(item => (
            <NavLink key={item.path} to={item.path} end>{item.label}</NavLink>
          ))}
        </nav>
      </header>
      <main id="portfolio-content" className="portfolio-main portfolio-grid" tabIndex={-1}>
        <Content />
      </main>
    </div>
  );
}

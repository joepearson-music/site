import React from "react";
import { Artwork } from "./Art";
import { Item, Section } from "./content";

export type SectionProps = {
  section: Section;
  selected: Item | null;
  select: React.Dispatch<React.SetStateAction<Item | null>>;
};

export function FilmPlayer({ item }: { item: Item }) {
  if (item.media.type !== "film") return null;
  return (item.media.youtube
    ? <iframe className="nh-player" title={item.title}
        src={"https://www.youtube-nocookie.com/embed/" + item.media.youtube + "?autoplay=1&playsinline=1"}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    : <video className="nh-player" src={item.link} controls autoPlay playsInline aria-label={item.title} />);
}

export function ItemAction({ item, playing, activate }: { item: Item; playing: boolean; activate: () => void }) {
  return item.media.type !== "link"
    ? <button type="button" onClick={activate}>
        {playing ? "Close video" : item.media.type === "film" ? "Play video" : item.action}
      </button>
    : <a href={item.link} target={item.link.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">{item.action}</a>;
}

export function VerticalProgram({ section, selected, select }: SectionProps) {
  return <section id={section.id} className="nh-section nh-list" aria-labelledby={section.id + "-heading"}>
    <div className="nh-line"><h2 id={section.id + "-heading"}>{section.title}</h2></div>
    {section.items.map(item => {
      const film = item.media.type === "film";
      const playing = film && selected === item;
      const activate = () => select(playing ? null : item);
      const artwork = <Artwork item={item} priority={item.id === "mozart"} />;
      return <article key={item.id} className={film || item.poster ? "nh-feature" : "nh-row"}>
        {playing ? <FilmPlayer item={item} /> : item.media.type === "link"
          ? <a className="nh-cover" href={item.link} aria-label={item.action + " " + item.title}
              target={item.link.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">{artwork}</a>
          : <button type="button" className="nh-cover" onClick={activate}
              aria-label={(film ? "Play " : "Book ") + item.title}>
              {artwork}
              {film && <span className="nh-play" aria-hidden="true" />}
            </button>}
        <div className="nh-info">
          <h3>{item.title}</h3>
          <p>{item.caption}</p>
          <ItemAction item={item} playing={playing} activate={activate} />
        </div>
      </article>;
    })}
  </section>;
}

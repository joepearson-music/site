import React from "react";
import YouTubePreview from "./components/YouTubePreview";

const About: React.FC = () => (
  <div className="about-content">
    <h1 className="about-title">About Me</h1>
    <p className="about-bio">
      Hello World! My name is Joe Pearson. I am a University of Pittsburgh
      Frederick Honors College student and this is my personal website. I
      publish my music solely on this domain. I am a 21-year-old conductor/composer and
      multi-instrumentalist, with past live performances as a cellist,
      guitarist, bass guitarist, pianist, drummer, vocalist, and percussionist. The
      performance of my piece “Fractal” at the 2025 Pitt Jazz Composers
      Concert was my World Premiere as a composer.
    </p>

    <h2 className="about-performances">Past Performances</h2>
    <div className="about-film">
      <YouTubePreview videoId="3H0TG2uoYTg" title="Past Performance" featured thumbnailQuality="hqdefault" />
    </div>
    <div className="about-film">
      <YouTubePreview videoId="wq8McOJZ4_Y" title="Past Performance" />
    </div>
    <div className="about-film">
      <YouTubePreview videoId="9Xb977omThA" title="Pitt Fall 2025 Music Performance Showcase" />
    </div>
    <div className="about-film">
      <YouTubePreview videoId="YgRoP9RM1Mw" title="Godfrey Lubullwa 2025 Piano Recital" />
    </div>
    <div className="about-film">
      <YouTubePreview videoId="ckZMItkf3sk" title="Fractal - Pitt 2025 Jazz Composers Concert" />
    </div>

    <ul className="about-list">
      <li>
        Borelli Edwards Galleries — Solo Guitar
      </li>

      <li>
        Beethoven Egmont Overture — Pitt Symphony Orchestra — Conducted by
        Joe Pearson
      </li>

      <li>
        Holst St. Paul&apos;s Suite — Pitt Symphony Orchestra — Conducted by
        Joe Pearson
      </li>

      <li>
        Big Idea Center / Saxbys Jazz Hour
        <img
          className="about-poster"
          src="/jazz%20hour%20teaser.jpeg"
          alt="Jazz Hour Teaser"
          width="800"
          height="1000"
          loading="lazy"
        />
      </li>

      <li>
        Pitt Jazz Ensemble Fall Concert
      </li>

      <li>
        Pitt Jazz Ensemble Kickoff Concert
      </li>

      <li>
        University of Pittsburgh Symphony Orchestra — Freedom of Thought and
        Action
      </li>

      <li>
        Grains and Greens with Tachyonmetry
      </li>
    </ul>
  </div>
);

export default About;

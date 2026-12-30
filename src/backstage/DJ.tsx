import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { prepareMargins } from "../layout/graphics";
import "../layout/Portfolio.css";
import "./DJ.css";

const path = "/backstage/DJ";
const title = "Joe Pearson | Wedding & Event DJ and Live Piano in PA & NY";
const description =
  "Book Joe Pearson for live piano, a DJ set or both at weddings and events in Pennsylvania and New York. East Coast travel available for an additional fee.";
const email = "joepearson@pitt.edu";
const phone = "(267) 333-3816";

// Add the WebP files under public/images/dj/ and describe each one here.
// A blank alt keeps that photo slot in preview mode without requesting a file.
const photos = {
  hero: { src: "/images/dj/hero.webp", alt: "", label: "Performance photo" },
  portrait: { src: "/images/dj/portrait.webp", alt: "", label: "Artist portrait" },
  event: { src: "/images/dj/wedding.webp", alt: "", label: "Event photo" },
};
const demoUrl: string = ""; // Add a public HTTPS link to the mix.
// Add approved entries as { quote: "...", credit: "..." }.
const testimonials: { quote: string; credit: string }[] = [];

const packages = [
  {
    name: "The Full Experience",
    text: "I’ll play piano for cocktail hour and the reception, then switch to the decks when the dance floor opens.",
  },
  {
    name: "Piano",
    text: "Live piano for cocktail hour and the reception only. A good fit if you want music under conversation and dinner.",
  },
  {
    name: "DJ",
    text: "An open dance floor DJ set of about two hours. Send your playlist before the event. Live guest requests and karaoke are optional extras.",
  },
];

const questions = [
  [
    "Where do you play?",
    "I play along the East Coast, especially in Pennsylvania and New York. I’m happy to travel for an additional fee. Send the venue or town so I can factor travel into your quote.",
  ],
  [
    "How far ahead should I book?",
    "Please book at least one month in advance. A signed agreement and a 40% deposit reserve your date. Sending an inquiry alone doesn’t hold it.",
  ],
  [
    "How do I get a rate?",
    "Every booking gets a custom quote. Choose a package and send your date, location and approximate schedule. If you’re still deciding, select “Help me choose.”",
  ],
  [
    "How do song requests and karaoke work?",
    "Send your DJ requests before the event at no extra charge. I prefer Spotify, but a playlist from any streaming service works. Live guest requests cost $100 and karaoke costs $100. Your venue must provide Wi-Fi for either option.",
  ],
  [
    "What equipment do you bring?",
    "I use Rekordbox and own an XDJ-RX3, a 12-inch monitor and a microphone. Let’s confirm what the room needs for audience sound before booking. The venue provides lighting.",
  ],
  [
    "Does the venue need a piano?",
    "Tell me whether the venue has a piano or keyboard and where you’d like me to play. We’ll confirm the instrument and setup before you book.",
  ],
];

function Photo({ slot }: { slot: keyof typeof photos }) {
  const { src, alt, label } = photos[slot];
  const [failed, setFailed] = useState(false);
  return (
    <figure className={"dj-photo dj-" + slot}>
      {alt.trim() && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={slot === "hero" ? "eager" : "lazy"}
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <span className="dj-record" aria-hidden="true" />
          <figcaption>{label} coming soon</figcaption>
        </>
      )}
    </figure>
  );
}

function usePage() {
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const oldTitle = document.title;
    document.title = title;
    const restore = Object.entries({ description, robots: "noindex, nofollow" }).map(
      ([name, content]) => {
        const old = document.head.querySelector<HTMLMetaElement>('meta[name="' + name + '"]');
        const tag = old || document.createElement("meta");
        const previous = tag.content;
        tag.name = name;
        tag.content = content;
        if (!old) document.head.appendChild(tag);
        return () => {
          if (old) old.content = previous;
          else tag.remove();
        };
      },
    );
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = "https://joepearson.music" + path;
    document.head.appendChild(canonical);

    let active = true;
    let stop: (() => void) | undefined;
    prepareMargins({ path, title, topic: "performance" })
      .then((mount) => {
        if (active && art.current) stop = mount(art.current);
      })
      .catch(() => {
        /* The content works without decorative canvas art. */
      });
    return () => {
      active = false;
      stop?.();
      canonical.remove();
      restore.forEach((reset) => reset());
      document.title = oldTitle;
    };
  }, []);
  return art;
}

function Inquiry({ choice, choose }: { choice: string; choose: (s: string) => void }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const body = new URLSearchParams();
    new FormData(form).forEach((value, key) => body.append(key, String(value)));
    setStatus("sending");
    try {
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!response.ok) throw new Error("Form submission failed");
      form.reset();
      choose("Help me choose");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form
      name="dj-booking"
      method="POST"
      data-netlify="true"
      data-netlify-honeypot="bot-field"
      aria-label="Booking inquiry"
      onSubmit={submit}
      onChange={() => {
        if (status === "sent") setStatus("idle");
      }}
    >
      <input type="hidden" name="form-name" value="dj-booking" />
      <div hidden>
        <label>
          Leave empty
          <input name="bot-field" autoComplete="off" />
        </label>
      </div>
      <fieldset disabled={status === "sending"}>
        <label className="dj-wide">
          Package
          <select name="package" value={choice} onChange={(e) => choose(e.target.value)}>
            <option>Help me choose</option>
            {packages.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          Your name *<input name="name" autoComplete="name" required />
        </label>
        <label>
          Email address *<input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Event type *
          <select name="event-type" defaultValue="" required>
            <option value="" disabled>
              Select an event
            </option>
            <option>Wedding</option>
            <option>Private party</option>
            <option>Corporate event</option>
            <option>Other</option>
          </select>
        </label>
        <label>
          Event date
          <input name="event-date" type="date" />
        </label>
        <label>
          Venue or town *<input name="venue" required />
        </label>
        <label>
          Estimated guests
          <input name="guest-count" type="number" min="1" />
        </label>
        <label className="dj-wide">
          Tell me about your event *
          <textarea
            name="message"
            rows={4}
            required
            maxLength={5000}
            placeholder="Timing, songs, venue setup or anything you’re still deciding."
          />
        </label>
        <button className="dj-button dj-wide" type="submit">
          {status === "sending" ? "Sending…" : "Send inquiry"}
        </button>
      </fieldset>
      <div role="status">
        {status === "sent" && (
          <p>Thanks for getting in touch. Your inquiry is in. Your date isn’t reserved yet.</p>
        )}
        {status === "error" && (
          <p>
            Something went wrong. Try again or{" "}
            <a href={"mailto:" + email}>email me directly</a>.
          </p>
        )}
      </div>
    </form>
  );
}

export default function DJ() {
  const art = usePage();
  const [choice, choose] = useState("Help me choose");
  const reviews = testimonials.filter((t) => t.quote.trim() && t.credit.trim());

  return (
    <div className="portfolio dj">
      <div className="portfolio-art" ref={art} aria-hidden="true">
        <div data-side="left" />
        <div data-side="right" />
      </div>
      <a className="portfolio-skip" href="#dj-main">
        Skip to content
      </a>
      <header className="portfolio-header portfolio-grid">
        <nav aria-label="Site navigation">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/resume">Resume</Link>
          <Link to="/backstage">Backstage</Link>
        </nav>
      </header>
      <main id="dj-main" tabIndex={-1}>
        <header className="dj-grid">
          <div>
            <p className="dj-label">Joe Pearson / Weddings &amp; events</p>
            <h1>
              Live piano.
              <br />
              <em>Open dance floor.</em>
            </h1>
            <p className="dj-lead">
              Piano while your guests catch up. A DJ set when they’re ready to dance. Book
              either one or both.
            </p>
            <p>East Coast · Pennsylvania &amp; New York</p>
            <a className="dj-button" href="#booking">
              Check your date
            </a>
          </div>
          <Photo slot="hero" />
        </header>
        <nav className="dj-nav" aria-label="On this page">
          <a href="#weddings">Weddings</a>
          <a href="#events">Events</a>
          <a href="#packages">Packages</a>
          <a href="#listen">Listen</a>
          <a href="#faq">FAQ</a>
          <a href="#booking">Booking</a>
        </nav>

        <section className="dj-grid">
          <Photo slot="portrait" />
          <div>
            <h2>Behind the decks</h2>
            <p>
              I’m Joe Pearson, a pianist, composer and conductor. I’ve been DJing for about
              five years, and I’m also half of the DJ duo The Spin Twins.
            </p>
            <p>
              At my most recent gig, I played for about 1,000 people at The Trimble in
              Nashville on four CDJ-3000s and a DJM-A9 mixer.
            </p>
            <p>
              What I love about both piano and DJing is timing. Sometimes that means leaving
              room for a conversation. Sometimes it means knowing when everyone wants one more
              chorus.
            </p>
          </div>
        </section>

        <section className="dj-grid">
          <div>
            <section id="weddings">
              <h2>Weddings</h2>
              <p>
                Tell me the song you both sing in the car and the one that always gets your
                family up. We’ll use those as a starting point, from piano at cocktail hour to
                the first track on the dance floor.
              </p>
            </section>
            <section id="events">
              <h2>Other events</h2>
              <p>
                Planning a birthday, a reunion or a company party? Let me know whether you want
                guests talking over piano, dancing to requests or doing a little of both.
              </p>
            </section>
          </div>
          <Photo slot="event" />
        </section>

        <section id="packages">
          <h2>Packages</h2>
          <p>Each event is quoted individually.</p>
          {packages.map((p, i) => (
            <article key={p.name}>
              <span className="dj-label" aria-hidden="true">
                0{i + 1}
              </span>
              <div>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </div>
              <a
                className="dj-button"
                href="#booking"
                aria-label={"Request a rate for " + p.name}
                onClick={() => choose(p.name)}
              >
                Request a rate
              </a>
            </article>
          ))}
        </section>

        <section id="listen">
          <p className="dj-label">Joe Pearson / DJ set</p>
          {demoUrl.trim() ? (
            <h2>
              <a href={demoUrl}>Listen to the demo mix</a>
            </h2>
          ) : (
            <h2>Demo mix coming soon</h2>
          )}
          <Link to="/">Explore my music</Link>
        </section>

        {reviews.length > 0 && (
          <section>
            <h2>Client feedback</h2>
            {reviews.map(({ quote, credit }) => (
              <figure key={credit + quote}>
                <blockquote>{quote}</blockquote>
                <figcaption>— {credit}</figcaption>
              </figure>
            ))}
          </section>
        )}

        <section id="faq">
          <h2>Frequently asked questions</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>

        <section id="booking" className="dj-grid" tabIndex={-1}>
          <div>
            <h2>Tell me about your night.</h2>
            <p>
              Send your date, venue and a song you’d love to hear. I’ll get back to you about
              availability and a custom rate.
            </p>
            <p>Please book at least one month ahead. A signed agreement and a 40% deposit reserve your date.</p>
            <address>
              <a href={"mailto:" + email}>{email}</a>
              <br />
              <a href="tel:+12673333816">{phone}</a>
            </address>
            <p className="dj-note">
              Fields marked * are required. An inquiry doesn’t reserve your date.
            </p>
          </div>
          <Inquiry choice={choice} choose={choose} />
        </section>

        <footer>
          <Link to="/">joepearson.music</Link>
          <a href="#dj-main">Back to top</a>
        </footer>
      </main>
    </div>
  );
}

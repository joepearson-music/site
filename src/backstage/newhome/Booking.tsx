import React, { useState } from "react";
import { contact, Item, packages, reviews } from "./content";
import { Arrow } from "./Art";

export function Contact() {
  return <address>
    <a href={"mailto:" + contact.email}>{contact.email}</a>
    <a href="tel:+12673333816">{contact.phone}</a>
  </address>;
}

export function Terms() {
  return <p>I quote each event based on the package, hours, venue setup and travel.
    Book at least a month ahead. A signed agreement and a 40% deposit reserve your date.</p>;
}

export function Details() {
  return <details className="jp-details"><summary>Booking details</summary>
    <div>
      <Terms />
      <p>I play the East Coast, mainly Pennsylvania and New York. Travel costs extra.</p>
    </div>
    <div>
      <details>
        <summary>Behind the decks</summary>
        <p>I’ve been DJing for five years. At The Trimble in Nashville, I played for about 1,000 people on four CDJ-3000s and a DJM-A9.</p>
      </details>
      <details>
        <summary>Sound and lighting</summary>
        <p>I use Rekordbox, an XDJ-RX3, a 12-inch monitor and a mic. We’ll confirm the piano and house sound before booking. The venue provides lighting.</p>
      </details>
      <details>
        <summary>Client reviews</summary>
        {reviews.length ? reviews.map(review =>
          <figure key={review.credit}><blockquote>{review.quote}</blockquote><figcaption>{review.credit}</figcaption></figure>
        ) : <p>Review placeholder · Awaiting client permission.</p>}
      </details>
    </div>
  </details>;
}

export function Booking({ initial }: { initial: Item }) {
  const [choice, setChoice] = useState(initial);
  const [status, setStatus] = useState<"ready" | "sending" | "sent" | "error">("ready");

  const service = ["lessons", "arranging", "compositions"].includes(choice.id);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const body = new URLSearchParams();
    new FormData(event.currentTarget).forEach((v, k) => body.append(k, String(v)));
    setStatus("sending");
    try {
      const response = await fetch("/", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString()
      });
      if (!response.ok) throw new Error();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }
  return <div className="jp-inquiry">
    <h2 id="jp-dialog-title">{service ? choice.title : "Check my date"}</h2>
    {status === "sent" ? <p role="status">Thanks, I’ll get back to you with availability and a quote. Your date isn’t reserved yet.</p> : <>
      {!service && <Terms />}
      <form name="dj-booking" method="post" onSubmit={submit} aria-label="Booking inquiry">
        <input type="hidden" name="form-name" value="dj-booking" />
        <label hidden>Leave blank<input name="bot-field" autoComplete="off" /></label>
        <fieldset disabled={status === "sending"}>
          <label>Package
            <select name="package" defaultValue={initial.media.type === "booking" ? initial.media.packageName : ""}
              onChange={event => setChoice(packages[event.currentTarget.selectedIndex])}>
              {packages.map(p => p.media.type === "booking" &&
                <option key={p.id} value={p.media.packageName}>{p.title}</option>)}
            </select>
          </label>
          {!service && <label>{choice.id === "studio" ? "Session date" : "Event date"}<input type="date" name="event-date" required /></label>}
          <p className="jp-wide">{choice.caption}</p>
          <label>Name<input name="name" required autoComplete="name" /></label>
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          {service ? <input type="hidden" name="event-type" value={choice.title} /> : <>
            <label>Venue or town<input name="venue" required /></label>
            <label>Booking type<select name="event-type" required defaultValue="">
              <option disabled value="">Choose event</option>
              <option>Studio session</option><option>Wedding</option><option>Private party</option><option>Corporate event</option><option>Other</option>
            </select></label>
          </>}
          <label className="jp-wide">{service ? "Message" : "Schedule, requests or session details (optional)"}
            <textarea name="message" rows={2} maxLength={5000} />
          </label>
          <button className="jp-primary jp-wide" type="submit">
            {status === "sending" ? "Sending…" : "Send inquiry"} <Arrow angle={-45} />
          </button>
        </fieldset>
        {status === "error" && <p role="alert">Couldn’t send. Try again or email me directly.</p>}
      </form>
    </>}
    <Contact />
  </div>;
}

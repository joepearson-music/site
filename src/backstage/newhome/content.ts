import sassafrass from "../../media/sassafrass.mp4";

export const contact = { email: "joepearson@pitt.edu", phone: "(267) 333-3816" };
export const reviews: { quote: string; credit: string }[] = [];
export type Item = {
  id: string;
  title: string;
  caption: string;
  action: string;
  link: string;
  poster?: string;
  media:
    | { type: "film"; youtube?: string }
    | { type: "booking"; packageName: string }
    | { type: "link" };
};
export type Section = {
  id: "conducting" | "piano" | "booking";
  title: string;
  items: Item[];
};

const assets = "/backstage-media/newhome/";
function film(id: string, title: string, caption: string, youtube: string,
  poster = "https://i.ytimg.com/vi/" + youtube + "/maxresdefault.jpg"): Item {
  return { id, title, caption, poster, action: "Watch on YouTube",
    link: "https://www.youtube.com/watch?v=" + youtube, media: { type: "film", youtube } };
}

function pending(id: string, title: string, caption: string, action = "Ask about this piece"): Item {
  return { id, title, caption, action,
    link: "mailto:" + contact.email + "?subject=" + encodeURIComponent(title), media: { type: "link" } };
}

function service(id: string, title: string, caption: string): Item {
  return { ...offer(id, title, title, caption), action: "Send inquiry" };
}

function offer(id: string, packageName: string, title: string, caption: string): Item {
  return { id, title, caption, action: "Check my date", link: "#booking", media: { type: "booking", packageName } };
}

export const packages = [
  offer("studio", "Studio Recording", "Studio Recording", "Tell me about the track, the part you need and your deadline."),
  offer("keys", "Piano", "Live Piano", "Piano for cocktail hour and your reception."),
  offer("decks", "DJ", "DJ Set", "About two hours on the decks. Guests can request songs."),
  offer("both", "The Full Experience", "Piano & DJ", "Live piano for cocktails and dinner. Then I DJ the dance floor."),
  service("lessons", "Music Lessons", "Tell me what you play and what you’d like to learn."),
  service("arranging", "Arranging", "What piece would you like arranged, and for which instruments?"),
  service("compositions", "Compositions", "Tell me about the occasion, ensemble and length of the piece you’d like me to write."),
];

export const sections: Section[] = [
  {
    id: "conducting", title: "Conducting", items: [
      // Johann Nepomuk della Croce, Mozart family, public domain.
      // https://commons.wikimedia.org/wiki/File:Croce_MozartFamilyPortrait.jpg
      { id: "mozart", title: "Mozart 38", caption: "“Prague” Symphony in D major, K. 504 · Score only",
        poster: assets + "mozart.webp", action: "Open score (PDF)", media: { type: "link" },
        link: "https://s9.imslp.org/files/imglnks/usimg/d/d0/IMSLP00070-Mozart_-_Symphony_No_38_in_D_Major_%28Prague%29%2C_K504.pdf" },
      film("egmont", "Egmont Overture", "Beethoven · Pitt Symphony Orchestra · Bellefield Hall", "DEywH2kTPhk", assets + "egmont.jpg"),
      pending("veni", "Veni Creator Spiritus", "Guillaume de Machaut · Recording pending"),
      pending("canzone", "Canzone X", "Recording pending"),
      film("fractal", "Fractal", "Joe Pearson · Pitt Jazz Composers Concert", "ckZMItkf3sk"),
      film("holst", "St. Paul's Suite", "Holst · Pitt Symphony Orchestra", "nAkN1-S5lvY"),
    ],
  },
  {
    id: "piano", title: "Piano", items: [
      film("lust", "Lust for Life", "Open Studio · Tahj Jones & Joe Pearson", "Y-aliyiA35g"),
      { id: "sassafrass", title: "Sassafrass", caption: "Pitt Jazz Ensemble · Joe Pearson on piano",
        link: sassafrass, poster: assets + "sassafrass.webp", action: "Play recording", media: { type: "film" } },
      film("persistence", "Persistence of Time", "Abigail Molek · Joe Pearson on piano", "3H0TG2uoYTg",
        "https://i.ytimg.com/vi/3H0TG2uoYTg/hqdefault.jpg"),
      pending("teaser", "Upcoming Piano Album (Teaser)", "Teaser recording pending"),
      pending("workbook", "Piano Workbook", "Coming soon", "Ask about the workbook"),
      pending("score", "Score Purchase", "Coming soon", "Ask about scores"),
    ],
  },
  { id: "booking", title: "Booking", items: packages },
];

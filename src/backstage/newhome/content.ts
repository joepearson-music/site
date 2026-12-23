// Source order and media from pages/Home.tsx. Reuse the recordings in Piano.
import silence from "../../media/ifsilence.mp4";
import protium from "../../media/protium.mp4";
import water from "../../media/water.mp4";
import petal from "../../media/asingle.mp4";
import sassafrass from "../../media/sassafrass.mp4";
import fractal from "../../media/fractal.mp4";
import freeWill from "../../media/freewillfinal.mp4";
import moving from "../../media/movingforward.mp4";
import keys from "../../media/ydkmn.mp4";
import brown from "../../media/iammmw.mp4";
import tripper from "../../media/day_tripper.mp4";
import bach from "../../media/bachcello.mp4";
import monk from "../../media/likemonk.mp4";
import trolley from "../../media/TTrolley.mp4";

export type Item = {
  id: string;
  title: string;
  caption: string;
  link: string;
  media:
    | { type: "film"; poster: string; duration: string; youtube?: string }
    | { type: "booking"; packageName: string }
    | { type: "pending" };
};
export type Section = {
  id: "conducting" | "piano" | "album" | "booking";
  title: string;
  items: Item[];
};

export const contact = { email: "joepearson@pitt.edu", phone: "(267) 333-3816" };
export const reviews: { quote: string; credit: string }[] = [];
const assets = "/backstage-media/newhome/";
// Replace this video still and clear the label when the performance photo arrives.
export const photo = { src: assets + "egmont.jpg", label: "Photo placeholder · Egmont video still" };

function performance(id: string, title: string, caption: string, duration: string,
  poster = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg"): Item {
  return { id, title, caption, link: "https://www.youtube.com/watch?v=" + id,
    media: { type: "film", youtube: id, poster, duration } };
}

// Poster frames taken 12 seconds before each file ends. Durations are rounded
// from the actual MP4s, which differ slightly from the printed CD sleeve.
function track(id: string, link: string, title: string, duration: string, caption = "Joe Pearson"): Item {
  return { id, title, caption, link,
    media: { type: "film", poster: assets + id + ".webp", duration } };
}

const jazz = track("sassafrass", sassafrass, "Sassafrass", "4:56", "Pitt Jazz Ensemble · Joe Pearson on piano");
const alicia = track("ydkmn", keys, "You Don’t Know My Name", "3:50", "Alicia Keys · Piano and voice");
const james = track("iammmw", brown, "It’s a Man’s Man’s Man’s World", "2:38", "James Brown · Piano and voice");
const blues = track("TTrolley", trolley, "Tour-Trolley", "4:04", "Studio keyboard and a live take on baby grand");

const album: Item[] = [
  track("ifsilence", silence, "if silence exists then where is it?", "2:30"),
  track("protium", protium, "protium", "2:17"),
  track("water", water, "are we all water?", "3:03"),
  track("asingle", petal, "a single petal of a rose", "1:52", "Duke Ellington · Two guitars and bass"),
  jazz,
  track("fractal", fractal, "Fractal", "3:04", "Pitt Jazz Composers Concert · Conducted by Joe Pearson"),
  track("freewillfinal", freeWill, "my argument for free will", "2:15"),
  track("movingforward", moving, "Moving Forward", "1:11"),
  alicia,
  james,
  track("day_tripper", tripper, "day tripper", "2:35", "Lennon & McCartney · Guitar and voice"),
  track("bachcello", bach, "Sarabande in G", "3:46", "J. S. Bach · Solo cello"),
  track("likemonk", monk, "Like Monk", "4:13"),
  blues,
];

function offer(id: string, packageName: string, title: string, caption: string): Item {
  return { id, title, caption, link: "#booking", media: { type: "booking", packageName } };
}

// Keep the package values compatible with the existing Netlify dj-booking form.
export const packages = [
  offer("both", "The Full Experience", "Piano + DJ", "Live piano for cocktails and dinner. Then I DJ the dance floor."),
  offer("keys", "Piano", "Live piano", "Piano for cocktail hour and your reception."),
  offer("decks", "DJ", "DJ set", "About two hours on the decks. Guests can request songs."),
];

export const sections: Section[] = [
  {
    id: "conducting", title: "Conducting", items: [
      performance("DEywH2kTPhk", "Egmont Overture", "Beethoven · Pitt Symphony Orchestra · Bellefield Hall", "7:50", photo.src),
      performance("nAkN1-S5lvY", "St. Paul’s Suite", "Holst · Pitt Symphony Orchestra", "12:57"),
      { id: "machaut", title: "Veni, creator spiritus", caption: "Machaut · Recording placeholder",
        link: "mailto:" + contact.email + "?subject=Veni%2C%20creator%20spiritus", media: { type: "pending" } },
      performance("ckZMItkf3sk", "Fractal", "Joe Pearson · Pitt Jazz Composers Concert", "3:21"),
    ],
  },
  {
    id: "piano", title: "Piano", items: [
      performance("3H0TG2uoYTg", "The Persistence of Time", "Abigail Molek · Joe Pearson on piano", "4:15",
        "https://i.ytimg.com/vi/3H0TG2uoYTg/hqdefault.jpg"),
      performance("wq8McOJZ4_Y", "Dream a Little Dream of Me", "Abigail Molek · Joe Pearson on piano", "2:51"),
      jazz, alicia, james, blues,
      performance("Y-aliyiA35g", "Lust for Life", "Open Studio · Tahj Jones & Joe Pearson", "3:20"),
    ],
  },
  { id: "album", title: "Album", items: album },
  { id: "booking", title: "DJ / Booking", items: packages },
];

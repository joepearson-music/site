import React, { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Board from "../backstage/components/BackstageFingerboardPage";
import Editor from "./Editor";
import Practice from "./Practice";
import "./theory.css";

const pages = [
  { id: "editor", path: "/theory", title: "Theory" },
  { id: "instruments", path: "/theory/instruments", title: "Instruments" },
  { id: "note", path: "/theory/notation", title: "Notes" },
  { id: "keysig", path: "/theory/exercises/keysig", title: "Key signatures" },
  { id: "interval", path: "/theory/exercises/interval", title: "Intervals" },
  { id: "scale", path: "/theory/exercises/scale", title: "Scales" },
  { id: "chord", path: "/theory/exercises/chord", title: "Chords" },
] as const;

export default function TheoryPage() {
  const { pathname, search } = useLocation();
  const page = pages.find((p) => p.path === pathname.replace(/\/$/, ""));
  useEffect(() => {
    const original = document.title;
    document.title = (page?.title ?? "Notation") + " · Music theory · Joe Pearson";
    return () => {
      document.title = original;
    };
  }, [page]);
  if (pathname.replace(/\/$/, "") === "/theory/exercises/note") return <Navigate replace to="/theory/notation" />;
  if (page?.id === "instruments" && ["guitar","violin","viola","cello"].includes(new URLSearchParams(search).get("instrument") ?? "")) return <Board />;
  if (!page) return <Navigate to={"/theory" + search} replace />;
  return (
    <div className="theory">
      <header className="th-heading">
        <h1>
          Music <em>theory</em>
        </h1>
        {page.id === "instruments" && <Link to="/theory">Back to theory</Link>}
        {page.id !== "editor" && page.id !== "instruments" && <nav aria-label="Theory exercises">
          {pages.map((p) => (
            <Link key={p.id} to={p.path} aria-current={page === p ? "page" : undefined}>
              {p.title}
            </Link>
          ))}
        </nav>}
      </header>
      {page.id === "editor" || page.id === "instruments" ? <Editor standalone={page.id === "instruments"} key={search} /> : <Practice key={page.id} type={page.id} />}
      <footer>
        Music notation in <a href="/licenses/Leland.txt">Leland</a> · A4 = 440 Hz
      </footer>
    </div>
  );
}

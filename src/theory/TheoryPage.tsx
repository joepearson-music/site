import React, { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Editor from "./Editor";
import KeyboardPage from "./KeyboardPage";
import Practice from "./Practice";
import "./theory.css";

const pages = [
  { id: "editor", path: "/theory", title: "Notation" },
  { id: "keyboard", path: "/theory/keyboard", title: "Keyboard" },
  { id: "note", path: "/theory/exercises/note", title: "Notes" },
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
  if (!page) return <Navigate to="/theory" replace />;
  return (
    <div className="theory">
      <header className="th-heading">
        <h1>
          Music <em>theory</em>
        </h1>
        <nav aria-label="Theory exercises">
          {pages.map((p) => (
            <Link key={p.id} to={p.path} aria-current={page === p ? "page" : undefined}>
              {p.title}
            </Link>
          ))}
        </nav>
      </header>
      {page.id === "editor" ? (
        <Editor key={search} />
      ) : page.id === "keyboard" ? (
        <KeyboardPage key={search} />
      ) : (
        <Practice key={page.id} type={page.id} />
      )}
      <footer>
        Music notation in <a href="/licenses/Leland.txt">Leland</a> · A4 = 440 Hz
      </footer>
    </div>
  );
}

// src/App.tsx
import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet } from "react-router-dom";
import "./fonts.css";

// Pages
import About from "./pages/About";
import Home from "./pages/Home";
import Resume from "./pages/Resume";
import NewMusic from "./pages/newmusic";
import SelfTitled from "./pages/selftitled";
import Pre876876 from "./pages/pre876876";
import Lessons from "./pages/lessons"; // NEW
import Backstage from "./backstage/Backstage";

import { INSTRUMENTS, fingerboardPath } from "./backstage/components/fingerboardModel";
import CirclePage from "./backstage/components/CirclePage";
import ChordBabel from "./backstage/components/ChordBabel";
import Research from "./research/Research";
import ResearchPaper from "./research/ResearchPaper";

const TheoryPage = React.lazy(() => import("./theory/TheoryPage"));
const Redesign = React.lazy(() => import("./backstage/redesign/Redesign"));

const SiteLayout: React.FC = () => {
  useEffect(() => {
    document.title = "joepearson.music";
  }, []);

  // Pages visible in the header (hotbar)
  const menuItems = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/resume", label: "Resume" },
  ];

  const styles: Record<string, React.CSSProperties> = {
    header: {
      backgroundColor: "#ffffff",
      padding: "12px 10px",
      textAlign: "center",
    },
    nav: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "15px",
    },
    link: {
      color: "black",
      textDecoration: "none",
      fontSize: "16px",
      padding: "5px",
    },
    mainContainer: {
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      fontFamily: '"Times New Roman", serif',
      backgroundColor: "#ffffff",
    },
    main: {
      flex: 1,
      padding: "20px",
      display: "flex",
      justifyContent: "center",
      alignItems: "flex-start",
      backgroundColor: "#ffffff",
    },
  };

  return (
    <div style={styles.mainContainer}>
      <header style={styles.header}>
        <nav style={styles.nav}>
          {menuItems.map((item) => (
            <Link key={item.path} to={item.path} style={styles.link}>
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
};

const App: React.FC = () => (
  <Router>
    <Routes>
      <Route path="/backstage/chordbabel" element={<Navigate replace to="/backstage/babel" />} />
      <Route path="/backstage/babel" element={<ChordBabel />} />
      <Route
        path="/backstage/redesign"
        element={<React.Suspense fallback={null}><Redesign page="home" /></React.Suspense>}
      />
      <Route
        path="/backstage/redesign/about"
        element={<React.Suspense fallback={null}><Redesign page="about" /></React.Suspense>}
      />
      <Route element={<SiteLayout />}>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/resume" element={<Resume />} />

        <Route path="/theory/*" element={<React.Suspense fallback={<p>Loading notation…</p>}><TheoryPage /></React.Suspense>} />

        {/* Unlisted research routes (accessible by direct URL only) */}
        <Route path="/research" element={<Research />} />
        <Route path="/research/on-temperament-and-tuning" element={<ResearchPaper />} />

        {/* Hidden-but-real routes */}
        <Route path="/selftitled" element={<SelfTitled />} />
        <Route path="/pre876876" element={<Pre876876 />} />
        <Route path="/newmusic" element={<NewMusic />} />
        <Route path="/lessons" element={<Lessons />} /> {/* NEW */}
        <Route path="/backstage" element={<Backstage />} />
        <Route path="/backstage/circle" element={<Navigate replace to="/circle" />} />
        <Route path="/circle" element={<CirclePage />} />
        <Route path="/backstage/fretboard" element={<Navigate replace to={"/theory/instruments" + window.location.search} />} />
        {["violin","viola","cello"].map(id => (
          <Route key={id} path={`/backstage/${id}`} element={<Navigate to={fingerboardPath(INSTRUMENTS[id])} replace />} />
        ))}
        <Route path="/viola" element={<Navigate to={fingerboardPath(INSTRUMENTS.viola)} replace />} />
        <Route path="/cello" element={<Navigate to={fingerboardPath(INSTRUMENTS.cello)} replace />} />
      </Route>
    </Routes>
  </Router>
);

export default App;

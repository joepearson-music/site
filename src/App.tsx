// src/App.tsx
import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet } from "react-router-dom";
import "./fonts.css";

// Pages
import Portfolio, { portfolioPages } from "./layout/Portfolio";
import NewMusic from "./pages/newmusic";
import SelfTitled from "./pages/selftitled";
import Pre876876 from "./pages/pre876876";
import Lessons from "./pages/lessons"; // NEW
import Backstage from "./backstage/Backstage";
import Password from "./backstage/Password";
import DJ from "./backstage/DJ";

import { INSTRUMENTS, fingerboardPath } from "./backstage/components/fingerboardModel";
import CirclePage from "./backstage/components/CirclePage";
import ChordBabel from "./backstage/components/ChordBabel";
import Research from "./research/Research";
import ResearchPaper from "./research/ResearchPaper";

const TheoryPage = React.lazy(() => import("./theory/TheoryPage"));
const NewHome = React.lazy(() => import("./backstage/newhome/NewHome"));

const SiteLayout: React.FC = () => {
  useEffect(() => {
    document.title = "joepearson.music";
  }, []);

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
          {portfolioPages.map((item) => (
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
      <Route path="/backstage/newhome" element={<React.Suspense fallback={null}><NewHome /></React.Suspense>} />
      <Route path="/backstage/password" element={<Password />} />
      <Route path="/backstage/wedproposal" element={<iframe title="Wedding agreement builder" src="/backstage/wedproposal/index.html" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0 }} />} />
      <Route path="/backstage/DJ" element={<DJ />} />
      <Route path="/backstage/chordbabel" element={<Navigate replace to="/backstage/babel" />} />
      <Route path="/backstage/babel" element={<ChordBabel />} />
      {portfolioPages.map(page => (
        <Route key={page.path} path={page.path} element={<Portfolio page={page} />} />
      ))}
      {/* Keep old bookmarks working on hosts without Netlify redirects. */}
      <Route path="/backstage/redesign" element={<Navigate replace to="/" />} />
      <Route path="/backstage/redesign/about" element={<Navigate replace to="/about" />} />
      <Route element={<SiteLayout />}>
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

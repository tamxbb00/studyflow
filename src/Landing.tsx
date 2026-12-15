import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Reveal from "./components/Reveal";
import FallingStars from "./components/FallingStars";
import Footer from "./components/Footer";
import { useAuth } from "./lib/authContext";
import { useLang } from "./i18n/langContext";
import "./Landing.css";

const SIGN_IN_PATH = "/login";
const SIGN_UP_PATH = "/signup";
const MAIN_PATH = "/dashboard";

/* If Google or Supabase sent the student back with an error, it is in the address bar. */
function readAuthError(): string | null {
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const fromQuery = new URLSearchParams(window.location.search);
  return fromHash.get("error_description") ?? fromQuery.get("error_description");
}

export default function Landing() {
  const { user, loading, configProblem, error: authError } = useAuth();
  const { t, toggle } = useLang();
  const [urlError] = useState<string | null>(readAuthError);

  // Already signed in: go straight to the main page.
  if (!loading && user) return <Navigate to={MAIN_PATH} replace />;

  // While Supabase checks the session, show only the background (no flash of the buttons).
  if (loading) return <main className="sf-landing" />;

  const problem = configProblem ?? authError ?? urlError;

  return (
    <main className="sf-landing">
      {/* glossy spheres + light streaks (right side) */}
      <div className="sf-scene" aria-hidden="true">
        <Reveal type="zoom-in" delay={200} className="sf-slot sf-slot-big">
          <div className="sf-sphere sf-blob" />
        </Reveal>
        <Reveal type="zoom-in" delay={450} className="sf-slot sf-slot-mid">
          <div className="sf-sphere sf-float-b" />
        </Reveal>
        <Reveal type="zoom-in" delay={600} className="sf-slot sf-slot-s1">
          <div className="sf-sphere sf-float-c" />
        </Reveal>
        <Reveal type="zoom-in" delay={750} className="sf-slot sf-slot-s2">
          <div className="sf-sphere sf-float-a" />
        </Reveal>
        <Reveal type="zoom-in" delay={900} className="sf-slot sf-slot-s3">
          <div className="sf-sphere sf-float-b" />
        </Reveal>
        <Reveal type="zoom-in" delay={500} className="sf-slot sf-slot-bl">
          <div className="sf-sphere sf-float-c" />
        </Reveal>
        <i className="sf-streak sf-streak-1" />
        <i className="sf-streak sf-streak-2" />
        <i className="sf-streak sf-streak-3" />
        <i className="sf-streak sf-streak-4" />
        <i className="sf-streak sf-streak-5" />
      </div>

      {/* calm falling stars: no cursor reaction, no spark cursor */}
      <FallingStars />

      {/* top bar */}
      <Reveal type="fade-down" delay={100} className="sf-nav-wrap">
        <header className="sf-nav">
          <span className="sf-logo" aria-label="StudyFlow">
            <span>STUDY</span>
            <span>FLOW</span>
          </span>
          <nav className="sf-nav-right" aria-label="Main">
            <Link to="/privacy" className="sf-nav-link">Privacy</Link>
            <button type="button" className="sf-lang" onClick={toggle}>
              {t("otherLanguage")}
            </button>
          </nav>
        </header>
      </Reveal>

      {/* hero text */}
      <section className="sf-hero" aria-labelledby="sf-title">
        <Reveal type="fade-right" delay={250}>
          <p className="sf-eyebrow">Made by TAMX Wize Technologies</p>
        </Reveal>
        <Reveal type="fade-right" delay={400}>
          <h1 id="sf-title" className="sf-title">StudyFlow</h1>
        </Reveal>
        <Reveal type="fade-left" delay={550}>
          <p className="sf-tagline">{t("tagline")}</p>
        </Reveal>
        <Reveal type="fade-up" delay={700}>
          <p className="sf-detail">
            Free for 10th, 11th and 12th (Tamil Nadu), Anna University and
            Bharathidasan University students.
          </p>
        </Reveal>
        <Reveal type="fade-up" delay={850}>
          <ul className="sf-features">
            <li>Subjects and notes</li>
            <li>Study plan</li>
            <li>Scan</li>
            <li>Ask AI</li>
          </ul>
        </Reveal>
        <Reveal type="zoom-in" delay={1000}>
          <div className="sf-actions">
            <Link to={SIGN_IN_PATH} className="sf-btn sf-btn-solid">Sign in</Link>
            <Link to={SIGN_UP_PATH} className="sf-btn sf-btn-outline">Create account</Link>
            <Link to="/contact" className="sf-btn sf-btn-outline sf-btn-contact">Contact</Link>
          </div>
        </Reveal>
        {problem && (
          <p role="alert" className="sf-error">
            {problem}
          </p>
        )}
      </section>

      <div className="sf-foot">
        
        <Footer />
      </div>
    </main>
  );
}
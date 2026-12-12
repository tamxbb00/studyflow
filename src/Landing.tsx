import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./lib/supabase"; // change to your own Supabase client path
import "./Landing.css";

// Change these if your routes are named differently
const SIGN_IN_PATH = "/login";
const SIGN_UP_PATH = "/signup";
const MAIN_PATH = "/dashboard";

export default function Landing() {
  const navigate = useNavigate();

  // Already signed in? Skip the welcome page.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate(MAIN_PATH, { replace: true });
    });
  }, [navigate]);

  return (
    <main className="sf-landing">
      <div className="sf-orb sf-orb-1" aria-hidden="true" />
      <div className="sf-orb sf-orb-2" aria-hidden="true" />
      <div className="sf-orb sf-orb-3" aria-hidden="true" />
      <div className="sf-orb sf-orb-4" aria-hidden="true" />

      <section className="sf-glass" aria-labelledby="sf-title">
        <h1 id="sf-title" className="sf-title">StudyFlow</h1>
        <p className="sf-tagline">
          Your subjects, notes and study plan in one calm place.
        </p>
        <p className="sf-detail">
          Free for 10th, 11th and 12th (Tamil Nadu), Anna University and
          Bharathidasan University students.
        </p>

        <ul className="sf-features">
          <li>Subjects and notes</li>
          <li>Study plan</li>
          <li>Scan</li>
          <li>Ask AI</li>
          <li>Tamil and English</li>
        </ul>

        <div className="sf-actions">
          <Link to={SIGN_IN_PATH} className="sf-btn sf-btn-solid">Sign in</Link>
          <Link to={SIGN_UP_PATH} className="sf-btn sf-btn-glass">Create account</Link>
        </div>
      </section>

      <footer className="sf-foot">© 2026 StudyFlow by TAMX Wize</footer>
    </main>
  );
}
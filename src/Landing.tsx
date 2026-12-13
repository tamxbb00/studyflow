import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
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
      <div className="sf-orb sf-orb-1" aria-hidden="true" />
      <div className="sf-orb sf-orb-2" aria-hidden="true" />
      <div className="sf-orb sf-orb-3" aria-hidden="true" />
      <div className="sf-orb sf-orb-4" aria-hidden="true" />

      <button type="button" className="sf-lang" onClick={toggle}>
        {t("otherLanguage")}
      </button>

      <section className="sf-glass" aria-labelledby="sf-title">
        <h1 id="sf-title" className="sf-title">StudyFlow</h1>
        <p className="sf-tagline">{t("tagline")}</p>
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

        {problem && (
          <p role="alert" className="sf-error">
            {problem}
          </p>
        )}
      </section>

      <footer className="sf-foot">
        © 2026 StudyFlow by TAMX Wize ·{" "}
        <Link to="/privacy" className="sf-foot-link">Privacy</Link>
      </footer>
    </main>
  );
}
import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Evalio — Quizzes et évaluations pour votre classe",
  description:
    "Evalio : quizzes et évaluations adaptés aux classes. Détection de focus, timing serveur, grading et résultats tracés.",
};

const features = [
  {
    title: "Timing serveur",
    text: "L'examen est contraint côté serveur : durée, fenêtres, tentatives.",
  },
  {
    title: "Focus native",
    text: "Détection de focus et FLAG_SECURE avec gestion des sorties (règles, avertissements).",
  },
  {
    title: "Grading & délibération",
    text: "Grande réponse, délibération et libération des résultats, avec traçabilité.",
  },
  {
    title: "Résultats & statistiques",
    text: "Score, appréciation par question, statistiques et leaderboard.",
  },
];

const roles = [
  {
    title: "Élève / Étudiant",
    text: "Consulte ses cours, lance une tentative, suit le timer, sauvegarde les réponses, consulte la correction.",
  },
  {
    title: "Enseignant",
    text: "Crée des quiz, gère les tentatives, gradue les réponses écrites, délibère et libère les résultats.",
  },
  {
    title: "Administrateur",
    text: "Anime la structure, les évaluations et les feuilles de notes au niveau établissement.",
  },
  {
    title: "Super administrateur",
    text: "Gère les établissements, les comptes et les paramètres globaux de la plateforme.",
  },
];

const endpoints = [
  { method: "GET", path: "/api/v1/health" },
  { method: "POST", path: "/api/v1/auth/register" },
  { method: "POST", path: "/api/v1/auth/login" },
  { method: "GET", path: "/api/v1/me" },
  { method: "POST", path: "/api/v1/auth/refresh" },
  { method: "POST", path: "/api/v1/auth/logout" },
  { method: "GET", path: "/api/v1/courses" },
  { method: "GET", path: "/api/v1/courses/:id" },
  { method: "GET", path: "/api/v1/courses/:id/quizzes" },
  { method: "POST", path: "/api/v1/enrollments" },
];

export default function Home() {
  return (
    <main>
      <header className="hero" id="top">
        <nav className="nav" aria-label="Navigation principale">
          <a className="nav__brand" href="#top">
            {/* TODO: remplacer par le logo primary final (web) */}
            <span className="nav__logo" style={{ fontFamily: "var(--font-family)", fontWeight: 700, fontSize: 24, color: "var(--color-primary)" }}>
              Evalio
            </span>
          </a>
          <div className="nav__links">
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#roles">Rôles</a>
            <a href="#contrat">Contrat API</a>
            <a href="#demo">Démo</a>
          </div>
          <a className="btn btn--primary btn--sm" href="#demo">Essayer l&apos;app</a>
        </nav>

        <section className="hero__content">
          <p className="hero__eyebrow">Quizzes et évaluations pour votre classe</p>
          <h1 className="hero__title">Les quizzes et évaluations, pensés pour la réalité du terrain.</h1>
          <p className="hero__lead">
            Evalio combine un timing serveur, une détection de focus native, un grading
            et des résultats tracés pour rendre les examens de classe fiables et
            transparents.
          </p>
          <div className="hero__cta">
            <a className="btn btn--primary" href="#demo">Démarrer la démo</a>
            <a className="btn btn--outline" href="#fonctionnalites">Fonctionnalités</a>
          </div>
          <p className="hero__note">Android · API Node/Express · MongoDB · Flutter</p>
        </section>
      </header>

      <section id="fonctionnalites" className="section">
        <h2 className="section__title">Fonctionnalités</h2>
        <div className="grid">
          {features.map((f) => (
            <article className="card" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="roles" className="section">
        <h2 className="section__title">Un produit, quatre rôles</h2>
        <div className="roles">
          {roles.map((r) => (
            <article className="role" key={r.title}>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="contrat" className="section">
        <h2 className="section__title">Contrat API</h2>
        <p className="section__lead">
          L&apos;app mobile parle un contrat versionné : routes REST v1, format d&apos;erreur unifié,
          JWT Bearer, rate limits et validations Zod.
        </p>
        <pre className="code">{endpoints.map((e) => `${e.method} ${e.path}`).join("\n")}</pre>
      </section>

      <section id="demo" className="cta">
        <h2 className="cta__title">Prêt à réinventer les examens de classe ?</h2>
        <p className="cta__lead">API, mobile et workflows métier au même endroit.</p>
        <a className="btn btn--primary" href="#top">Voir le dépôt</a>
      </section>

      <footer className="footer">
        <p>Evalio — quizzes et évaluations pour votre classe.</p>
      </footer>
    </main>
  );
}

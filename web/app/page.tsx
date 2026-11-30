import type { Metadata } from "next";
import Image from "next/image";
import { LandingScrollReveal } from "./_components/LandingScrollReveal";
import { Icon } from "./_components/Icon";
import { ScreenshotSlider } from "./_components/ScreenshotSlider";
import type { Screenshot } from "./_components/ScreenshotSlider";

export const metadata: Metadata = {
  title: "Evalio — L'app étudiante pour vos évaluations en classe",
  description:
    "Téléchargez l'app étudiante Evalio (APK v1.0.0) : timing serveur, focus protégé, grading et résultats tracés. Portail web pour les quatre rôles.",
};

/* L'APK est servi depuis public/downloads/ (fichier déposé par l'équipe projet). */
const APK_URL =
  "https://github.com/TRAORERamatou/Evalio/releases/download/v1.0.0/evalio-v1.0.0.apk";

/* Icônes SVG partagées : composant `Icon` + jeux d'icônes dans
   web/app/_components/Icon.tsx. Aucune dépendance externe, aucun emoji. */
const features = [
  {
    icon: "clock" as const,
    title: "Timing serveur",
    text: "Durée, fenêtres et tentatives contrôlées par l'API : le chrono reste juste, même si le réseau faiblit.",
  },
  {
    icon: "shield" as const,
    title: "Focus protégé",
    text: "Sorties de l'application détectées et FLAG_SECURE activé : chaque événement est tracé selon les règles du quiz.",
  },
  {
    icon: "clipboard-check" as const,
    title: "Grading & délibération",
    text: "Réponses écrites corrigées, délibération puis libération des résultats par l'enseignant, avec historique des notes.",
  },
  {
    icon: "chart" as const,
    title: "Résultats & statistiques",
    text: "Score, appréciation par question, statistiques et classement, consultables après publication.",
  },
];

const steps = [
  {
    title: "Rejoignez votre cours",
    text: "Installez l'app, créez votre compte étudiant et saisissez le code transmis par votre enseignant.",
  },
  {
    title: "Lancez votre tentative",
    text: "Depuis « Mes cours », ouvrez l'évaluation : questions et chrono sont fournis par Evalio.",
  },
  {
    title: "Consultez vos résultats",
    text: "Après délibération et publication par l'enseignant, retrouvez votre note et le corrigé détaillé.",
  },
];

const roles = [
  {
    icon: "phone" as const,
    title: "Étudiant",
    badge: "Application mobile",
    text: "Mes cours, tentatives, sauvegarde des réponses, suivi du focus et résultats. C'est l'APK téléchargeable ici.",
    action: { label: "Télécharger l'app", href: APK_URL },
  },
  {
    icon: "book" as const,
    title: "Enseignant",
    badge: "PWA",
    text: "Crée des quiz, gère les tentatives, corrige les réponses écrites, délibère et publie les résultats.",
    action: { label: "Se connecter", href: "/login" },
  },
  {
    icon: "users" as const,
    title: "Administrateur",
    badge: "PWA",
    text: "Anime programmes, promotions, classes et feuilles de notes à l'échelle de son établissement.",
  },
  {
    icon: "shield" as const,
    title: "Super administrateur",
    badge: "PWA",
    text: "Gère les établissements, les comptes et les paramètres globaux de la plateforme.",
  },
];

const screenshots: Screenshot[] = [
  {
    src: "/screenshots/01-courses.png",
    alt: "Écran Mes cours de l'application Evalio avec la liste des cours et le bouton Rejoindre un cours",
    title: "Mes cours",
    text: "Vos cours et vos évaluations en un coup d'œil.",
  },
  {
    src: "/screenshots/02-attempt.png",
    alt: "Écran d'évaluation en cours dans Evalio avec le chrono, la question et les réponses possibles",
    title: "Évaluation en cours",
    text: "Chrono serveur et réponses sauvegardées au fil de l'eau.",
  },
  {
    src: "/screenshots/03-results.png",
    alt: "Écran Votre résultat dans Evalio avec la note finale et le détail des réponses",
    title: "Votre résultat",
    text: "Note finale et corrigé détaillé après publication.",
  },
];

const installSteps = [
  {
    title: "Téléchargez le fichier",
    text: "Appuyez sur le bouton : le fichier evalio.apk est enregistré sur votre appareil.",
  },
  {
    title: "Autorisez l'installation",
    text: "Paramètres > Sécurité (ou Confidentialité) > Installer des applications inconnues : autorisez l'application qui ouvrira le fichier.",
  },
  {
    title: "Installez l'application",
    text: "Ouvrez evalio.apk depuis le gestionnaire de fichiers, puis confirmez l'installation.",
  },
  {
    title: "Rejoignez votre classe",
    text: "Ouvrez Evalio, créez votre compte étudiant et entrez le code de cours fourni par votre enseignant.",
  },
];

export default function Home() {
  return (
    <div className="landing" id="top">
      <a className="skip-link" href="#contenu">Aller au contenu principal</a>
      {/* Fallback sans JavaScript : les éléments `data-reveal` restent visibles. */}
      <noscript>
        <style>{`[data-reveal]{opacity:1 !important;transform:none !important;transition:none !important;}`}</style>
      </noscript>
      <LandingScrollReveal />

      <header className="site-header">
        <div className="container site-header__inner">
          <a className="brand" href="#top" aria-label="Evalio — retour en haut de page">
            <Image
              src="/assets/logo-primary.png"
              alt="Evalio"
              width={168}
              height={56}
              priority
            />
          </a>
          <nav className="site-nav" aria-label="Navigation principale">
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#comment-ca-marche">Comment ça marche</a>
            <a href="#roles">Rôles</a>
            <a href="#apercu">Aperçu</a>
          </nav>
          <a className="btn btn--secondary btn--sm header-cta" href="/login">
            Se connecter
          </a>
        </div>
      </header>

      <main id="contenu">
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero__inner">
            <p className="hero__eyebrow">L'évaluation en classe, repensée</p>
            <h1 className="hero__title" id="hero-title">
              Le bon quiz, au bon moment, <span>sans approximation.</span>
            </h1>
            <p className="hero__lead">
              Evalio accompagne étudiants et enseignants : timing maîtrisé, focus
              protégé, correction rigoureuse et résultats tracés. Téléchargez
              l'app étudiante et rejoignez votre classe en quelques secondes.
            </p>
            <div className="hero__actions">
              <a className="btn btn--primary" href={APK_URL} download="evalio.apk">
                <Icon name="download" />
                Télécharger l'app étudiante (.apk)
              </a>
              <a className="btn btn--secondary" href="/login">
                <Icon name="arrow-right" />
                Accéder au portail web
              </a>
            </div>
            <p className="hero__note">
              APK v1.0.0 · Installation directe, sans Play Store
            </p>
          </div>

          <div className="hero__visual">
            <div className="container">
              <div className="hero__showcase">
                <div className="hero__phone hero__phone--left">
                  <Image
                    src="/screenshots/01-courses.png"
                    alt="Écran Mes cours de l'application Evalio"
                    fill
                    sizes="260px"
                  />
                </div>
                <div className="hero__phone hero__phone--right">
                  <Image
                    src="/screenshots/03-results.png"
                    alt="Écran de résultat d'une évaluation dans Evalio"
                    fill
                    sizes="260px"
                  />
                </div>
                <div className="hero__phone hero__phone--center">
                  <Image
                    src="/screenshots/02-attempt.png"
                    alt="Écran d'évaluation en cours avec le chrono dans Evalio"
                    fill
                    priority
                    sizes="(max-width: 900px) 80vw, 300px"
                  />
                </div>
                <div className="hero__floating">
                  <span className="hero__floating-icon">
                    <Icon name="clock" />
                  </span>
                  <span>
                    <strong>Timing serveur</strong>
                    <small>Le chrono ne dépend pas du téléphone</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="fonctionnalites" aria-labelledby="fonctionnalites-title">
          <div className="container">
            <div className="section__head" data-reveal>
              <p className="section__eyebrow">Fonctionnalités</p>
              <h2 className="section__title" id="fonctionnalites-title">
                Tout ce qu'il faut pour une évaluation fiable
              </h2>
              <p className="section__lead">
                Une seule chaîne, du lancement du quiz à la publication des
                notes : côté serveur pour les règles, côté mobile pour l'usage.
              </p>
            </div>
            <div className="grid grid--features">
              {features.map((feature, index) => (
                <article
                  className="card"
                  key={feature.title}
                  data-reveal
                  data-reveal-delay={index * 80}
                >
                  <span className="card__icon">
                    <Icon name={feature.icon} />
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--alt" id="comment-ca-marche" aria-labelledby="etapes-title">
          <div className="container">
            <div className="section__head" data-reveal>
              <p className="section__eyebrow">Comment ça marche</p>
              <h2 className="section__title" id="etapes-title">
                Trois étapes, du cours au résultat
              </h2>
            </div>
            <ol className="steps">
              {steps.map((step, index) => (
                <li
                  className="step"
                  key={step.title}
                  data-reveal
                  data-reveal-delay={index * 80}
                >
                  <span className="step__number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="roles" aria-labelledby="roles-title">
          <div className="container">
            <div className="section__head" data-reveal>
              <p className="section__eyebrow">Un produit, quatre rôles</p>
              <h2 className="section__title" id="roles-title">
                Chacun a son espace
              </h2>
              <p className="section__lead">
                L'app mobile est dédiée aux étudiants. Les autres rôles
                travaillent depuis les espaces web d'Evalio.
              </p>
            </div>
            <div className="roles">
              {roles.map((role, index) => (
                <article
                  className="role"
                  key={role.title}
                  data-reveal
                  data-reveal-delay={index * 80}
                >
                  <div className="role__top">
                    <span className="role__icon">
                      <Icon name={role.icon} />
                    </span>
                    <span className="role__badge">{role.badge}</span>
                  </div>
                  <h3>{role.title}</h3>
                  <p>{role.text}</p>
                  {role.action && (
                    <a className="role__link" href={role.action.href}>
                      {role.action.label}
                      <Icon name="arrow-right" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--alt" id="apercu" aria-labelledby="apercu-title">
          <div className="container">
            <div className="section__head" data-reveal>
              <p className="section__eyebrow">Aperçu</p>
              <h2 className="section__title" id="apercu-title">
                L'application, en images
              </h2>
              <p className="section__lead">
                Une interface claire, pensée pour les usages réels des étudiants
                et des enseignants.
              </p>
            </div>
            {/* Slider d'apparu : scroll natif + snap, contrôlé par le client. */}
            <ScreenshotSlider screenshots={screenshots} />
          </div>
        </section>

        <section className="section download" id="telecharger" aria-labelledby="download-title">
          <div className="container download__inner" data-reveal>
            <div>
              <p className="section__eyebrow download__eyebrow">Téléchargement</p>
              <h2 className="download__title" id="download-title">
                L'app étudiante, directement sur votre Android.
              </h2>
              <p className="download__lead">
                Pas besoin de Play Store : récupérez l'APK depuis cette page et
                installez-le en quelques étapes.
              </p>
              <a className="btn btn--primary" href={APK_URL} download="evalio.apk">
                <Icon name="download" />
                Télécharger evalio.apk (v1.0.0)
              </a>
              <div className="download__meta" aria-label="Informations sur le fichier">
                <span>Fichier : evalio.apk</span>
                <span>Version v1.0.0</span>
                <span>Sans Play Store</span>
              </div>
            </div>
            <div>
              <ol className="install-steps">
                {installSteps.map((step) => (
                  <li key={step.title}>
                    <span className="install-steps__icon" aria-hidden="true">
                      <Icon name="check" />
                    </span>
                    <span>
                      <strong>{step.title}</strong>
                      <small>{step.text}</small>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="download__warning">
                N'installez pas l'APK depuis un site tiers : utilisez
                uniquement le fichier proposé sur cette page.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer__inner">
          <div className="footer__identity">
            <a className="footer__brand" href="#top" aria-label="Evalio — retour en haut de page">
              <Image src="/assets/logo-primary.png" alt="Evalio" width={132} height={44} />
            </a>
            <p>Quizzes et évaluations pour votre classe.</p>
          </div>
          <nav className="footer__links" aria-label="Liens de pied de page">
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#comment-ca-marche">Comment ça marche</a>
            <a href="#roles">Rôles</a>
            <a href="#apercu">Aperçu</a>
            <a href="#telecharger">Télécharger l'app</a>
            <a href="/login">Se connecter</a>
            <a href="/register">Créer un compte étudiant</a>
          </nav>
        </div>
        <div className="container footer__bottom">
          <p>© 2026 Evalio. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}

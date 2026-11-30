import { createFileRoute, Link } from "@tanstack/react-router";
import { CloudSun, Activity, Camera, MapPin } from "lucide-react";
import { BLOCK_STYLE_SCRIPT, BlockStyleToggle } from "../components/BlockStyleToggle";
import { ScrollHint } from "../components/ScrollHint";
import { StoreLinks } from "../components/StoreLinks";
import { MobilePreview } from "../mobile-preview/MobilePreview";
import { PlanComparison } from "../premium/PlanComparison";
import { PremiumSection } from "../premium/PremiumSection";

import landingCss from "../landing.css?url";

const title = "River’Sense | Préparez vos sorties pêche en rivière";
const description =
  "Activité des poissons heure par heure, météo et données de rivière. Découvrez River’Sense, l’application mobile pour préparer vos sorties pêche.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: landingCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Inter+Tight:wght@300;400;500;600&display=swap",
      },
    ],
    // Mode clair choisi lors d'une visite précédente : appliqué avant l'affichage.
    scripts: [{ children: BLOCK_STYLE_SCRIPT }],
  }),
  component: Index,
});

const features = [
  {
    icon: Activity,
    label: "Choisir son créneau",
    title: "L’activité heure par heure",
    body: "Comparez les moments de la journée selon l’espèce recherchée. La courbe vous aide à repérer les créneaux où l’activité est estimée plus forte.",
  },
  {
    icon: CloudSun,
    label: "Lire les conditions",
    title: "La météo et la rivière",
    body: "Consultez les prévisions, le niveau et le débit lorsque les relevés sont disponibles, ainsi qu’une estimation de la température et de la turbidité de l’eau.",
  },
  {
    icon: Camera,
    label: "Garder une trace",
    title: "Le carnet de prises",
    body: "Enregistrez vos prises, identifiez l’espèce grâce à la détection par IA et retrouvez vos statistiques annuelles.",
  },
];

function Index() {
  return (
    <div className="rs-site">
      <a className="rs-skip" href="#contenu">
        Aller au contenu
      </a>
      <header className="rs-header">
        <a className="rs-banner" href="/" aria-label="River’Sense, accueil">
          <img
            src="/riversense-banniere.png"
            alt="River’Sense · Catch the moment"
            width="2048"
            height="768"
            fetchPriority="high"
          />
        </a>
        <BlockStyleToggle />
      </header>
      <main id="contenu">
        <section className="rs-hero rs-panel" aria-labelledby="hero-title">
          <div className="rs-hero-inner">
            <div className="rs-intro">
              <h1 id="hero-title">
                Analysez, <em>et saisissez le bon moment pour pêcher</em>
              </h1>
              <p className="rs-lead">
                L’activité des poissons, la météo et les conditions de la rivière au même endroit
                pour préparer votre prochaine sortie.
              </p>
              <StoreLinks />
              <p className="rs-coverage">
                <MapPin size={15} aria-hidden="true" /> Rivières de France métropolitaine
              </p>
            </div>
            <MobilePreview />
          </div>
        </section>
        <section className="rs-features" id="fonctionnalites" aria-labelledby="features-title">
          <h2 id="features-title">
            Chaque sortie commence
            <br />
            bien avant le premier lancer.
          </h2>
          <div className="rs-feature-grid">
            {features.map(({ icon: Icon, label, title: heading, body }) => (
              <article key={heading} className="rs-feature">
                <span className="rs-feature-icon">
                  <Icon size={23} aria-hidden="true" />
                </span>
                <p>{label}</p>
                <h3>{heading}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
        <PremiumSection />
        <PlanComparison />
      </main>
      <ScrollHint />
      <footer className="rs-footer rs-panel">
        <div className="rs-footer-grid">
          <img
            className="rs-footer-logo"
            src="/river-sense-footer-mark.webp"
            alt="River’Sense — Catch the Moment"
            width="620"
            height="175"
            loading="lazy"
            decoding="async"
          />
          <nav aria-labelledby="footer-legal">
            <h2 id="footer-legal">Informations légales</h2>
            <ul>
              <li>
                <Link to="/confidentialite">Politique de confidentialité</Link>
              </li>
              <li>
                <Link to="/conditions-utilisation">Conditions d’utilisation</Link>
              </li>
              <li>
                <a href="#assistance">Assistance</a>
              </li>
            </ul>
          </nav>
          <div id="assistance">
            <h2>Contact</h2>
            <a className="rs-footer-email" href="mailto:riversense-mobile@orange.fr">
              riversense-mobile@orange.fr
            </a>
          </div>
        </div>
        <p className="rs-footer-copyright">© 2026 River’Sense. Tous droits réservés.</p>
      </footer>
    </div>
  );
}

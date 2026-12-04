import { CalendarDays, Camera, ChartColumn, MapPinned } from "lucide-react";

import { CatchBookPreview } from "./CatchBookPreview";

const catchFeatures = [
  {
    icon: Camera,
    label: "Enregistrez une prise",
    title: "La reconnaissance par l’IA",
    body: "L’IA évolutive reconnaît l’espèce et ajoute la prise à votre carnet. Chaque photo participe à l’apprentissage de l’IA.",
  },
  {
    icon: CalendarDays,
    label: "Retrouvez chaque sortie",
    title: "Le calendrier des sorties",
    body: "Le calendrier montre vos jours de pêche, et chaque prise a sa fiche avec la taille, le lieu et une note.",
  },
  {
    icon: ChartColumn,
    label: "Relisez votre saison",
    title: "Les statistiques de prises",
    body: "Le graphique annuel suit vos prises mois par mois, et les statistiques comparent vos espèces.",
  },
  {
    icon: MapPinned,
    label: "Revoyez vos coins de pêche",
    title: "La carte des prises",
    body: "La carte situe chacune de vos prises sur la rivière où vous l’avez faite.",
  },
];

export function PremiumSection() {
  return (
    <>
      <section className="rs-panel" id="premium" aria-labelledby="premium-title">
        <div className="rs-hero-inner rs-premium-layout">
          <div className="rs-intro">
            <h2 className="rs-showcase-title rs-catch-title" id="premium-title">
              Le carnet de prises, <em>la mémoire de vos sorties</em>
            </h2>
            <p className="rs-lead">
              De la photo au bilan de la saison, retrouvez vos prises et les moments qui les
              accompagnent.
            </p>
          </div>
          <CatchBookPreview />
        </div>
      </section>
      <section className="rs-features" aria-labelledby="catch-analysis-title">
        <h2 id="catch-analysis-title">Analysez votre saison de pêche</h2>
        <div className="rs-feature-grid rs-catch-feature-grid">
          {catchFeatures.map(({ icon: Icon, label, title, body }) => (
            <article key={title} className="rs-feature">
              <span className="rs-feature-icon">
                <Icon size={23} aria-hidden="true" />
              </span>
              <p>{label}</p>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

import { CalendarDays, Camera, ChartColumn, MapPinned } from "lucide-react";

import { CatchBookPreview } from "./CatchBookPreview";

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
      <section className="rs-features rs-catch-analysis" aria-labelledby="catch-analysis-title">
        <h2 id="catch-analysis-title">Analysez votre saison de pêche</h2>
        <ul className="rs-premium-benefits">
          <li>
            <Camera size={20} aria-hidden="true" />
            <p>
              <strong>Enregistrez une prise.</strong> L’IA évolutive reconnaît l’espèce et ajoute la
              prise à votre carnet. Chaque photo participe à l’apprentissage de l’IA.
            </p>
          </li>
          <li>
            <CalendarDays size={20} aria-hidden="true" />
            <p>
              <strong>Retrouvez chaque sortie.</strong> Le calendrier montre vos jours de pêche, et
              chaque prise a sa fiche&nbsp;: taille, lieu et note.
            </p>
          </li>
          <li>
            <ChartColumn size={20} aria-hidden="true" />
            <p>
              <strong>Relisez votre saison.</strong> Le graphique annuel suit vos prises mois par
              mois, et les statistiques comparent vos espèces.
            </p>
          </li>
          <li>
            <MapPinned size={20} aria-hidden="true" />
            <p>
              <strong>Revoyez vos coins de pêche.</strong> La carte situe chacune de vos prises sur
              la rivière où vous l’avez faite.
            </p>
          </li>
        </ul>
      </section>
    </>
  );
}

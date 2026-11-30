import { CalendarDays, Camera, ChartColumn, MapPinned } from "lucide-react";

import { CatchBookPreview } from "./CatchBookPreview";

export function PremiumSection() {
  return (
    <section className="rs-panel" id="premium" aria-labelledby="premium-title">
      <div className="rs-hero-inner rs-premium-layout">
        <CatchBookPreview />
        <div className="rs-intro">
          <h2 id="premium-title">Plus qu’un simple carnet de pêche, un autre outil d’analyse</h2>
          <ul className="rs-premium-benefits">
            <li>
              <Camera size={20} aria-hidden="true" />
              <p>
                <strong>Enregistrez une prise.</strong> L’IA évolutive reconnaît l’espèce et ajoute
                la prise à votre carnet. Chaque photo participe à l’apprentissage de l’IA.
              </p>
            </li>
            <li>
              <CalendarDays size={20} aria-hidden="true" />
              <p>
                <strong>Retrouvez chaque sortie.</strong> Le calendrier montre vos jours de pêche,
                et chaque prise a sa fiche : taille, lieu et note.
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
                <strong>Revoyez vos coins de pêche.</strong> La carte situe chacune de vos prises
                sur la rivière où vous l’avez faite.
              </p>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

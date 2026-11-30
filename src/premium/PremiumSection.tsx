import { Camera, ChartColumn, CloudSun, ShieldCheck } from "lucide-react";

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
                la prise à votre album. Chaque photo participe à l’apprentissage de l’IA.
              </p>
            </li>
            <li>
              <ChartColumn size={20} aria-hidden="true" />
              <p>
                <strong>Relisez votre saison.</strong> Consultez le graphique annuel, retrouvez les
                prises du mois et comparez vos résultats de pêche par espèce.
              </p>
            </li>
            <li>
              <CloudSun size={20} aria-hidden="true" />
              <p>
                <strong>Sachez à quoi vous attendre.</strong> Activez la fonction météo heure par
                heure et découvrez comment sera le ciel pendant votre partie de pêche.
              </p>
            </li>
            <li>
              <ShieldCheck size={20} aria-hidden="true" />
              <p>
                <strong>River’Sense est gratuit et sans création de compte.</strong> L’abonnement
                Premium offre des fonctionnalités supplémentaires tout en supprimant les publicités.
              </p>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

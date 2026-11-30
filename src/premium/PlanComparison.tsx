import { Check, Handshake, Minus, Smartphone, UserRoundX } from "lucide-react";

import { StoreLinks } from "../components/StoreLinks";

type Row = { label: string; free: boolean };

/** Fonctions de l'appli, gratuites ou réservées à Premium (choix du propriétaire du 30 novembre
 * 2026 : localisation automatique et reconnaissance par l'IA gratuites). */
const groups: { title: string; rows: Row[] }[] = [
  {
    title: "Conditions de pêche",
    rows: [
      { label: "Activité des poissons, 13 espèces sur 6 jours", free: true },
      { label: "Niveau et débit de la rivière", free: true },
      { label: "Météo sur 6 jours", free: true },
      { label: "Météo sur le graphique d’activité", free: false },
      { label: "Météo heure par heure", free: false },
      { label: "Température et turbidité de l’eau", free: false },
    ],
  },
  {
    title: "Carnet de prises",
    rows: [
      { label: "Enregistrement des prises (taille, lieu, note)", free: true },
      { label: "Reconnaissance de l’espèce par l’IA", free: true },
      { label: "Localisation automatique depuis la photo", free: true },
      { label: "Graphique annuel et calendrier des sorties", free: true },
      { label: "Statistiques par espèce", free: false },
      { label: "Carte des prises", free: false },
    ],
  },
  {
    title: "Application",
    rows: [
      { label: "Sans création de compte", free: true },
      { label: "Sans publicité", free: false },
    ],
  },
];

function Mark({ on }: { on: boolean }) {
  return on ? (
    <>
      <Check className="rs-plan-yes" size={16} aria-hidden="true" />
      <span className="rs-sr-only">Inclus</span>
    </>
  ) : (
    <>
      <Minus className="rs-plan-no" size={16} aria-hidden="true" />
      <span className="rs-sr-only">Non inclus</span>
    </>
  );
}

export function PlanComparison() {
  return (
    <section className="rs-features" id="gratuit-premium" aria-labelledby="plans-title">
      <div className="rs-plan-layout">
        <div className="rs-plan-intro">
          <h2 id="plans-title">Comparer les formules</h2>
          <p>
            River’Sense réunit tout ce qu’il faut savoir avant une sortie : l’activité des poissons,
            le niveau et le débit de la rivière, la météo, et un carnet pour garder la trace de vos
            prises.
          </p>
          <p>
            <strong>La version gratuite donne accès à toutes ces fonctions de base</strong>, sans
            limite de durée.
          </p>
          <p>
            <strong>Premium affine l’analyse</strong> : météo heure par heure, température et
            turbidité de l’eau, statistiques par espèce et carte de vos prises. Et il n’y a plus de
            publicité. Le premier mois est gratuit.
          </p>
          <p>
            <strong>Aucune formule ne demande de compte.</strong> Vos prises et leurs positions GPS
            restent sur votre téléphone : elles ne sont jamais partagées.
          </p>
          <ul className="rs-plan-badges">
            <li>
              <UserRoundX size={15} aria-hidden="true" /> Sans compte
            </li>
            <li>
              <Smartphone size={15} aria-hidden="true" /> Données sur votre téléphone
            </li>
            <li>
              <Handshake size={15} aria-hidden="true" /> Sans engagement
            </li>
          </ul>
          <StoreLinks />
        </div>
        <div className="rs-plan-wrap">
          <table className="rs-plan-table">
            <caption className="rs-sr-only">
              Fonctions de River’Sense dans la version gratuite et avec l’abonnement Premium
            </caption>
            <thead>
              <tr>
                <td />
                <th scope="col">Gratuit</th>
                <th scope="col" className="rs-plan-premium">
                  Premium
                </th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.title}>
                <tr className="rs-plan-group">
                  <th scope="colgroup" colSpan={2}>
                    {group.title}
                  </th>
                  <td className="rs-plan-premium" />
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>
                      <Mark on={row.free} />
                    </td>
                    <td className="rs-plan-premium">
                      <Mark on />
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </div>
    </section>
  );
}

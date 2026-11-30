export const MONTHS = [
  "jan",
  "fév",
  "mar",
  "avr",
  "mai",
  "juin",
  "juil",
  "août",
  "sept",
  "oct",
  "nov",
  "déc",
];
export const FULL_MONTHS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
/** Hauteur commune des quatre vues du bloc « Mes prises » (graphique, calendrier, espèces, carte),
 * un peu plus grande que l'ancienne carte IGN (décision du propriétaire du 25 novembre 2026). */
export const CATCH_VIEW_HEIGHT = 353;

export const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
export const WEEKDAY_NAMES = [
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
  "dimanche",
];

/** Mois du calendrier : nombre de jours et place du 1er (0 = lundi). */
export function monthLayout(year: number, month: number): { days: number; offset: number } {
  return {
    days: new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
    offset: (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7,
  };
}

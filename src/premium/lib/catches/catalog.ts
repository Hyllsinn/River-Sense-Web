/** Independent of local river presence: an incomplete river list must not veto a catch. */
export const CATCH_SPECIES = [
  {
    id: "alburnus_alburnus",
    label: "Ablette",
  },
  {
    id: "anguilla_anguilla",
    label: "Anguille",
  },
  {
    id: "barbus_barbus",
    label: "Barbeau",
  },
  {
    id: "micropterus_salmoides",
    label: "Black-bass",
  },
  {
    id: "abramis_brama",
    label: "Brème",
  },
  {
    id: "esox_lucius",
    label: "Brochet",
  },
  {
    id: "carassius_carassius",
    label: "Carassin",
  },
  {
    id: "cyprinus_carpio",
    label: "Carpe",
  },
  {
    id: "cyprinus_carpio_mirror",
    label: "Carpe miroir",
  },
  {
    id: "squalius_cephalus",
    label: "Chevesne",
  },
  {
    id: "rutilus_rutilus",
    label: "Gardon",
  },
  {
    id: "gobio_gobio",
    label: "Goujon",
  },
  {
    id: "thymallus_thymallus",
    label: "Ombre",
  },
  {
    id: "perca_fluviatilis",
    label: "Perche",
  },
  {
    id: "lepomis_gibbosus",
    label: "Perche-soleil",
  },
  {
    id: "ameiurus_melas",
    label: "Poisson-chat",
  },
  {
    id: "scardinius_erythrophthalmus",
    label: "Rotengle",
  },
  {
    id: "sander_lucioperca",
    label: "Sandre",
  },
  {
    id: "silurus_glanis",
    label: "Silure",
  },
  { id: "tinca_tinca", label: "Tanche" },
  {
    id: "oncorhynchus_mykiss",
    label: "Truite arc-en-ciel",
  },
  {
    id: "salmo_trutta",
    label: "Truite fario",
  },
  {
    id: "leuciscus_leuciscus",
    label: "Vandoise",
  },
  {
    id: "other",
    label: "Autre espèce / indéterminée",
  },
] as const;
export type CatchSpeciesId = (typeof CATCH_SPECIES)[number]["id"];
export const speciesLabel = (id: string) =>
  CATCH_SPECIES.find((s) => s.id === id)?.label ?? "Espèce indéterminée";
export const isCatchSpecies = (id: unknown): id is CatchSpeciesId =>
  CATCH_SPECIES.some((s) => s.id === id);

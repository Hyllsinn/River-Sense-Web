import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

/** Clé du choix gardé dans le navigateur, et script appliqué avant l'affichage (pas de flash). */
export const BLOCK_STYLE_KEY = "riversense-site-blocks";
export const BLOCK_STYLE_SCRIPT = `try{if(localStorage.getItem("${BLOCK_STYLE_KEY}")==="light")document.documentElement.dataset.blocks="light"}catch(e){}`;

/**
 * Bouton « Mode clair » / « Mode sombre » de la bannière : comme Paramètres › Apparence dans
 * l'appli, il passe les blocs du site et des exemples en palette « Lichen » (claire) ou sombre.
 * Sombre par défaut ; le choix est gardé dans ce navigateur.
 */
export function BlockStyleToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    setLight(document.documentElement.dataset["blocks"] === "light");
  }, []);
  function toggle() {
    const next = !light;
    setLight(next);
    if (next) document.documentElement.dataset["blocks"] = "light";
    else delete document.documentElement.dataset["blocks"];
    try {
      localStorage.setItem(BLOCK_STYLE_KEY, next ? "light" : "dark");
    } catch {
      // Stockage indisponible : le choix vaut pour cette visite.
    }
  }
  const Icon = light ? Moon : Sun;
  return (
    <button type="button" className="rs-mode-toggle" aria-pressed={light} onClick={toggle}>
      <Icon size={15} aria-hidden="true" />
      {light ? "Mode sombre" : "Mode clair"}
    </button>
  );
}

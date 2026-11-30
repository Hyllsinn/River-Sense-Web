import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * Indice de défilement (les barres de défilement sont masquées) : une flèche dans un rond, en bas
 * de l'écran, qui clignote lentement et disparaît dès le premier défilement de la page.
 */
export function ScrollHint() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (window.scrollY > 0) return;
    if (document.documentElement.scrollHeight <= window.innerHeight + 1) return;
    setVisible(true);
    const hide = () => {
      setVisible(false);
      window.removeEventListener("scroll", hide);
    };
    window.addEventListener("scroll", hide, { passive: true });
    return () => window.removeEventListener("scroll", hide);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      className="rs-scroll-hint"
      aria-label="Faire défiler la page"
      onClick={() => window.scrollBy({ top: window.innerHeight * 0.8, behavior: "smooth" })}
    >
      <ChevronDown size={20} aria-hidden="true" />
    </button>
  );
}

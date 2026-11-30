import { ChevronDown } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";

/**
 * Indice de défilement d'un téléphone d'exemple (les barres de défilement sont masquées) : une
 * flèche dans un rond, en bas de l'écran du téléphone, qui clignote lentement et disparaît dès le
 * premier défilement de cet écran.
 */
export function ScrollHint({ target }: { target: RefObject<HTMLElement | null> }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = target.current;
    if (!node || node.scrollTop > 0) return;
    if (node.scrollHeight <= node.clientHeight + 1) return;
    setVisible(true);
    const hide = () => {
      setVisible(false);
      node.removeEventListener("scroll", hide);
    };
    node.addEventListener("scroll", hide, { passive: true });
    return () => node.removeEventListener("scroll", hide);
  }, [target]);
  if (!visible) return null;
  return (
    <button
      type="button"
      className="rs-scroll-hint"
      aria-label="Faire défiler l’exemple"
      onClick={() =>
        target.current?.scrollBy({ top: target.current.clientHeight * 0.7, behavior: "smooth" })
      }
    >
      <ChevronDown size={18} aria-hidden="true" />
    </button>
  );
}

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
    if (!node) return;
    let scrolled = node.scrollTop > 0;
    // Réévaluée à chaque changement de taille : le carnet n'est réduit qu'après le premier
    // affichage, et ne défile plus une fois réduit. Au moins 24 px cachés pour afficher la flèche.
    const update = () => setVisible(!scrolled && node.scrollHeight - node.clientHeight > 24);
    const hide = () => {
      scrolled = true;
      setVisible(false);
      node.removeEventListener("scroll", hide);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    for (const child of node.children) observer.observe(child);
    node.addEventListener("scroll", hide, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", hide);
    };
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

import { BatteryFull, Signal, Wifi } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ScrollHint } from "../components/ScrollHint";
import "./styles.css";

export function PreviewPhone({
  caption,
  children,
  appWidth,
}: {
  caption: string;
  children: ReactNode;
  /**
   * Largeur d'écran de l'appli, en pixels CSS (390 : téléphone courant). Le contenu est mis en
   * page à cette largeur, avec les marges de l'appli, puis réduit à la taille du téléphone :
   * le rendu est celui de l'appli. Sans valeur, le contenu suit la largeur du téléphone.
   */
  appWidth?: number;
}) {
  const captionId = useId();
  const screen = useRef<HTMLDivElement>(null);
  usePressFeedback(screen);
  const zoom = useAppZoom(screen, appWidth);
  return (
    <figure className="mobile-demo-frame">
      <div className="mobile-demo-phone">
        <div className="mobile-demo-screen">
          <div className="mobile-demo-status" aria-hidden="true">
            <span>9:41</span>
            <span className="mobile-demo-camera" />
            <span className="mobile-demo-status-icons">
              <Signal size={12} />
              <Wifi size={12} />
              <BatteryFull size={16} />
            </span>
          </div>
          <div
            className={`mobile-demo mobile-demo-scroll ${appWidth ? "mobile-demo-scroll-app" : ""}`}
            ref={screen}
            role="region"
            aria-labelledby={captionId}
            tabIndex={0}
          >
            {appWidth ? (
              <div className="mobile-demo-app" style={{ width: appWidth, zoom }}>
                {children}
              </div>
            ) : (
              children
            )}
          </div>
          <ScrollHint target={screen} />
          <div className="mobile-demo-gesture" aria-hidden="true" />
        </div>
      </div>
      <figcaption id={captionId} className="mobile-demo-caption">
        {caption}
      </figcaption>
    </figure>
  );
}

const FEEDBACK_MS = 50;
const CONTROLS = 'button, [role="button"], a[class*="rounded"], a.panel';

/**
 * Retour d'appui de l'appli (ButtonPressFeedback) limité à l'écran du téléphone : le contrôle
 * reste vert 50 ms après le clic, en plus du :active natif (styles.css).
 */
function usePressFeedback(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const flash = (event: Event) => {
      if (event instanceof PointerEvent && event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>(CONTROLS);
      if (
        !control ||
        !root.contains(control) ||
        control.matches(':disabled, [aria-disabled="true"], [data-press-feedback="off"]')
      )
        return;
      clearTimeout(timers.get(control));
      control.setAttribute("data-press-feedback", "");
      timers.set(
        control,
        setTimeout(() => {
          control.removeAttribute("data-press-feedback");
          timers.delete(control);
        }, FEEDBACK_MS),
      );
    };
    root.addEventListener("pointerdown", flash, true);
    root.addEventListener("click", flash, true);
    return () => {
      root.removeEventListener("pointerdown", flash, true);
      root.removeEventListener("click", flash, true);
      timers.forEach((timer, control) => {
        clearTimeout(timer);
        control.removeAttribute("data-press-feedback");
      });
    };
  }, [ref]);
}

/** Réduction du contenu mis en page à `appWidth` pour qu'il tienne dans l'écran du téléphone. */
function useAppZoom(ref: React.RefObject<HTMLElement | null>, appWidth: number | undefined) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const host = ref.current;
    if (!host || !appWidth) return;
    // Arrondi par défaut : le contenu réduit ne dépasse jamais la largeur de l'écran.
    const update = () => setZoom(Math.floor((host.clientWidth / appWidth) * 1000) / 1000);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ref, appWidth]);
  return zoom;
}

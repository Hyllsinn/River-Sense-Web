import { BatteryFull, Signal, Wifi } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import "./styles.css";

export function PreviewPhone({ caption, children }: { caption: string; children: ReactNode }) {
  const captionId = useId();
  const screen = useRef<HTMLDivElement>(null);
  usePressFeedback(screen);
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
            className="mobile-demo mobile-demo-scroll"
            ref={screen}
            role="region"
            aria-labelledby={captionId}
            tabIndex={0}
          >
            {children}
          </div>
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

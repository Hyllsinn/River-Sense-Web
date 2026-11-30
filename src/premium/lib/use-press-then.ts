import { useCallback, useEffect, useRef, useState } from "react";

/** Durée pendant laquelle l'élément touché garde sa couleur d'appui avant que la vue change
 * (demande du propriétaire du 25 novembre 2026 : sinon le changement est trop rapide pour voir
 * l'appui). Les tests la mettent à 0 : l'action est alors immédiate. */
export const pressTiming = { visibleMs: 150 };

/** `press(key, action)` : marque `key` comme appuyé (`pressed`), puis lance `action` une fois la
 * couleur vue. Un nouvel appui remplace le précédent ; rien ne part après le démontage. */
export function usePressThen<K>(): {
  pressed: K | null;
  press: (key: K, action: () => void) => void;
} {
  const [pressed, setPressed] = useState<K | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const press = useCallback((key: K, action: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    if (pressTiming.visibleMs <= 0) {
      action();
      return;
    }
    setPressed(key);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPressed(null);
      action();
    }, pressTiming.visibleMs);
  }, []);
  return { pressed, press };
}

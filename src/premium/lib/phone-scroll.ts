/**
 * Défilement de l'écran du téléphone de l'aperçu. Dans l'appli, le carnet fait défiler la page
 * (`window`) ; sur le site, il fait défiler l'écran du téléphone, sans bouger la page du site.
 */
export function phoneScroll(node: Element) {
  const host = node.closest<HTMLElement>(".mobile-demo-scroll");
  if (!host)
    return {
      top: 0,
      scrollY: window.scrollY,
      height: window.innerHeight,
      scale: 1,
      scrollTo: (options: ScrollToOptions) => window.scrollTo(options),
    };
  const app = host.querySelector<HTMLElement>(".mobile-demo-app");
  return {
    top: host.getBoundingClientRect().top,
    scrollY: host.scrollTop,
    height: host.clientHeight,
    /** Réduction du contenu (`PreviewPhone` avec `appWidth`) : écran ÷ pixels CSS du carnet. */
    scale: app && app.offsetWidth ? app.getBoundingClientRect().width / app.offsetWidth : 1,
    scrollTo: (options: ScrollToOptions) => host.scrollTo(options),
  };
}

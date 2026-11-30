import { ArrowUpRight, Smartphone } from "lucide-react";

/** Liens vers les boutiques mobiles (accueil et tuile « Comparer les formules »). */
export function StoreLinks() {
  return (
    <div className="rs-actions" aria-label="Boutiques mobiles" role="group">
      <a className="rs-store-link" href="https://apps.apple.com/fr/iphone/today">
        <span className="rs-store-icon rs-store-icon-apple" aria-hidden="true">
          <Smartphone size={25} />
        </span>
        <span>
          <small>Télécharger sur</small>
          <strong>App Store</strong>
        </span>
        <ArrowUpRight className="rs-store-arrow" size={15} aria-hidden="true" />
      </a>
      <a className="rs-store-link" href="https://play.google.com/store/apps?hl=fr">
        <svg className="rs-store-icon" viewBox="0 0 32 32" aria-hidden="true">
          <path fill="#32BBF1" d="M5 3v26l13-13z" />
          <path fill="#00D086" d="M5 3c.6-.5 1.4-.5 2.2 0l15.7 8.9L18 16z" />
          <path fill="#FFCC33" d="m18 16 4.9-4.1 5.5 3.1c.9.5.9 1.5 0 2l-5.5 3.1z" />
          <path fill="#FF4761" d="m18 16 4.9 4.1L7.2 29c-.8.5-1.6.5-2.2 0z" />
        </svg>
        <span>
          <small>Télécharger sur</small>
          <strong>Google Play</strong>
        </span>
        <ArrowUpRight className="rs-store-arrow" size={15} aria-hidden="true" />
      </a>
    </div>
  );
}

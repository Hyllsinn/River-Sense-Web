// Copied from the River'Sense app (src/components/riversense/CatchThumbnail.tsx); `sm:` sizes removed
// because the phone preview stays narrow on every screen.
import { Fish } from "lucide-react";
import { useCatchPhoto } from "./lib/catches/use-catch-photo";
import type { CatchEntry } from "./lib/catches/storage";
import { FISH_SPECIES_IMAGES } from "./lib/fish-species-images";

/** Vignette carrée arrondie : la photo de la prise, sinon le dessin de l'espèce sur fond neutre. */
export function CatchThumbnail({
  entry,
  className = "size-16",
}: {
  entry: CatchEntry;
  className?: string;
}) {
  const url = useCatchPhoto(entry, "thumbnail")?.url;
  const drawing = FISH_SPECIES_IMAGES[entry.speciesId];
  return (
    <span
      aria-hidden="true"
      data-catch-thumbnail={url ? "photo" : "drawing"}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-foreground/[0.06] ${className}`}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : drawing ? (
        <img
          src={drawing}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain p-1.5"
        />
      ) : (
        <Fish className="size-7 text-primary" />
      )}
    </span>
  );
}

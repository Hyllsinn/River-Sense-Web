// Copied from the River'Sense app (src/components/riversense/CatchSheet.tsx); `sm:` sizes removed
// because the phone preview stays narrow on every screen.
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { ChevronRight, Fish, MapPin, Pencil, Ruler, Trash2, X } from "lucide-react";
import { CATCH_SPECIES, speciesLabel } from "./lib/catches/catalog";
import { catchEditFields, editedCatchTime } from "./lib/catches/edit-time";
import { nearestTown, type CatchLocation } from "./lib/catches/map";
import { CATCH_NOTE_MAX, cleanCatchNote, type CatchEntry } from "./lib/catches/storage";
import { useCatchPhoto } from "./lib/catches/use-catch-photo";
import { FISH_SPECIES_IMAGES } from "./lib/fish-species-images";
import { usePressThen } from "./lib/use-press-then";
import { CatchThumbnail } from "./CatchThumbnail";

const CatchMiniMap = lazy(() => import("./CatchMap").then((m) => ({ default: m.CatchMiniMap })));
const CatchLocationEditor = lazy(() =>
  import("./CatchMap").then((m) => ({ default: m.CatchLocationEditor })),
);

const action =
  "flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-secondary px-4 py-2 text-sm transition-colors hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring";
const input =
  "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-ring";
const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
});

/** « 12 novembre · 08 h 42 », à l'heure de Paris. */
function catchWhen(caughtAt: string) {
  const time = catchEditFields(caughtAt).time.replace(":", " h ");
  return { day: dayFormat.format(new Date(caughtAt)), time };
}
const sizeText = (sizeCm: number) => `${sizeCm.toLocaleString("fr-FR")} cm`;
const placeText = (location: CatchLocation) => `Près de ${nearestTown(location)}`;

function SpeciesDrawing({ entry, className }: { entry: CatchEntry; className: string }) {
  const drawing = FISH_SPECIES_IMAGES[entry.speciesId];
  return drawing ? (
    <img src={drawing} alt="" className={className} />
  ) : (
    <Fish className="size-12 text-primary" aria-hidden />
  );
}

/** Carte d'une prise dans le mois agrandi : vignette, espèce, date et heure, taille, lieu.
 * Un appui ouvre sa fiche (décision du propriétaire du 25 novembre 2026). */
export function CatchCard({ entry, onOpen }: { entry: CatchEntry; onOpen: (id: string) => void }) {
  const { pressed, press } = usePressThen<string>();
  const label = speciesLabel(entry.speciesId);
  const when = catchWhen(entry.caughtAt);
  return (
    <li>
      <button
        type="button"
        aria-label={`Voir la prise : ${label}, ${when.day} à ${when.time}`}
        // La carte garde la couleur d'appui un instant avant que la fiche s'ouvre.
        onClick={() => press(entry.id, () => onOpen(entry.id))}
        className={`inner-panel flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring ${pressed ? "!border-active !bg-active [&_*]:!text-active-foreground" : ""}`}
      >
        <CatchThumbnail entry={entry} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{label}</span>
          <time dateTime={entry.caughtAt} className="block text-sm text-muted-foreground">
            {when.day} · {when.time}
          </time>
          {(entry.sizeCm !== undefined || entry.location) && (
            <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
              {entry.sizeCm !== undefined && (
                <span className="flex items-center gap-1">
                  <Ruler className="size-3.5" aria-hidden />
                  {sizeText(entry.sizeCm)}
                </span>
              )}
              {entry.location && (
                <span className="flex min-w-0 items-center gap-1">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{placeText(entry.location)}</span>
                </span>
              )}
            </span>
          )}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}

/** Fiche de prise : remplace le bloc du carnet. Photo (non cliquable) ou dessin de l'espèce,
 * mini-carte pour tous, bouton Modifier ; la modification se fait dans la fiche. */
export function CatchSheet({
  entry,
  disabled,
  onClose,
  onSave,
  onDelete,
}: {
  entry: CatchEntry;
  disabled: boolean;
  onClose: () => void;
  onSave: (entry: CatchEntry) => string | null;
  onDelete: (id: string) => string | null;
}) {
  const [editing, setEditing] = useState(false);
  const photo = useCatchPhoto(entry, "image");
  const label = speciesLabel(entry.speciesId);
  const when = catchWhen(entry.caughtAt);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, [editing]);
  return (
    <div>
      <div className="relative">
        {photo ? (
          <img
            src={photo.url}
            alt={`Photo de la prise : ${label}`}
            className={`block w-full object-cover ${editing ? "aspect-[2/1]" : "aspect-[4/3]"}`}
          />
        ) : (
          <div className="flex aspect-[2/1] w-full items-center justify-center bg-foreground/[0.06] p-6">
            <SpeciesDrawing entry={entry} className="h-full w-auto max-w-full object-contain" />
          </div>
        )}
        <button
          type="button"
          aria-label={editing ? "Fermer sans enregistrer" : "Fermer la fiche"}
          onClick={() => (editing ? setEditing(false) : onClose())}
          className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-full border border-border bg-secondary shadow-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="p-4">
        {editing ? (
          <CatchEditForm
            entry={entry}
            disabled={disabled}
            titleRef={title}
            onSave={(next) => {
              const failure = onSave(next);
              if (!failure) setEditing(false);
              return failure;
            }}
            onDelete={onDelete}
          />
        ) : (
          <>
            <h2
              id="catch-sheet-title"
              ref={title}
              tabIndex={-1}
              className="font-display text-2xl font-semibold break-words"
            >
              {label}
            </h2>
            <p className="text-sm text-muted-foreground">
              <time dateTime={entry.caughtAt}>
                {when.day} · {when.time}
              </time>
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="inner-panel min-w-0 p-3">
                <dt className="label-caps">Taille</dt>
                <dd className="text-lg font-semibold">
                  {entry.sizeCm === undefined ? "—" : sizeText(entry.sizeCm)}
                </dd>
              </div>
              <div className="inner-panel min-w-0 p-3">
                <dt className="label-caps">Lieu</dt>
                <dd className="text-sm font-semibold break-words">
                  {entry.location ? placeText(entry.location) : "Non renseigné"}
                </dd>
              </div>
            </dl>
            {entry.location && (
              <div className="mt-3">
                <Suspense fallback={null}>
                  <CatchMiniMap location={entry.location} />
                </Suspense>
              </div>
            )}
            {/* Note libre du pêcheur, affichée seulement si elle existe : elle s'écrit dans
                « Modifier » (décisions du propriétaire du 29 novembre 2026). */}
            {entry.note && (
              <div className="inner-panel mt-3 min-w-0 p-3">
                <p className="label-caps">Note</p>
                <p data-catch-note className="mt-1 text-sm whitespace-pre-line break-words">
                  {entry.note}
                </p>
              </div>
            )}
            <button
              type="button"
              className={`${action} mt-4 w-full`}
              disabled={disabled}
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" aria-hidden />
              Modifier
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Modification dans la fiche : tout est enregistré d'un coup avec « Enregistrer » ; la croix
 * de la fiche sort sans enregistrer. « Supprimer » garde la confirmation existante. */
function CatchEditForm({
  entry,
  disabled,
  titleRef,
  onSave,
  onDelete,
}: {
  entry: CatchEntry;
  disabled: boolean;
  titleRef: React.Ref<HTMLHeadingElement>;
  onSave: (entry: CatchEntry) => string | null;
  onDelete: (id: string) => string | null;
}) {
  const [species, setSpecies] = useState(entry.speciesId);
  const [fields, setFields] = useState(() => catchEditFields(entry.caughtAt));
  const [size, setSize] = useState(entry.sizeCm?.toString() ?? "");
  const [note, setNote] = useState(entry.note ?? "");
  const [location, setLocation] = useState(entry.location);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const label = speciesLabel(entry.speciesId);
  const when = catchWhen(entry.caughtAt);
  useEffect(() => {
    if (!confirm) return;
    const node = dialog.current;
    node?.showModal?.();
    return () => node?.close?.();
  }, [confirm]);

  function save() {
    const caughtAt = editedCatchTime(fields.date, fields.time, entry.caughtAt);
    if (
      !caughtAt ||
      Date.parse(caughtAt) < Date.UTC(1900, 0, 1) ||
      Date.parse(caughtAt) > Date.now() + 60_000
    ) {
      setError("Choisissez une date et une heure valides, non futures.");
      return;
    }
    const sizeCm = size.trim() === "" ? undefined : Number(size.replace(",", "."));
    if (sizeCm !== undefined && (!Number.isFinite(sizeCm) || sizeCm <= 0)) {
      setError("La taille doit être un nombre supérieur à zéro.");
      return;
    }
    const { sizeCm: _size, location: _location, note: _note, ...rest } = entry;
    const cleanNote = cleanCatchNote(note);
    const failure = onSave({
      ...rest,
      speciesId: species,
      caughtAt,
      ...(sizeCm === undefined ? {} : { sizeCm }),
      ...(location ? { location } : {}),
      ...(cleanNote ? { note: cleanNote } : {}),
    });
    setError(failure ?? "");
  }

  return (
    <>
      <h2
        id="catch-sheet-title"
        ref={titleRef}
        tabIndex={-1}
        className="font-display text-2xl font-semibold"
      >
        Modifier la prise
      </h2>
      <div className="mt-4 grid min-w-0 grid-cols-2 gap-3">
        <label className="col-span-2 min-w-0 text-sm">
          Espèce
          <select
            className={input}
            value={species}
            disabled={disabled}
            onChange={(event) => {
              const next = CATCH_SPECIES.find((item) => item.id === event.target.value);
              if (next) setSpecies(next.id);
            }}
          >
            {CATCH_SPECIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm">
          Date
          <input
            className={input}
            type="date"
            required
            min="1900-01-01"
            value={fields.date}
            disabled={disabled}
            onChange={(e) => setFields({ ...fields, date: e.target.value })}
          />
        </label>
        <label className="min-w-0 text-sm">
          Heure
          <input
            className={input}
            type="time"
            required
            value={fields.time}
            disabled={disabled}
            onChange={(e) => setFields({ ...fields, time: e.target.value })}
          />
        </label>
        <label className="col-span-2 min-w-0 text-sm">
          Taille (cm)
          <input
            className={input}
            type="text"
            inputMode="decimal"
            value={size}
            disabled={disabled}
            onChange={(e) => setSize(e.target.value)}
          />
        </label>
        <label className="col-span-2 min-w-0 text-sm">
          Note
          <textarea
            className={`${input} min-h-24 resize-y`}
            rows={3}
            maxLength={CATCH_NOTE_MAX}
            value={note}
            disabled={disabled}
            placeholder="Leurre, technique, conditions, souvenir…"
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="mt-1 block text-right text-xs text-muted-foreground tabular-nums">
            {note.length}/{CATCH_NOTE_MAX}
          </span>
        </label>
      </div>
      {location && (
        <div className="mt-4">
          <Suspense fallback={null}>
            <CatchMiniMap location={location} />
          </Suspense>
        </div>
      )}
      <Suspense fallback={null}>
        {!disabled && <CatchLocationEditor value={location} onChange={setLocation} />}
      </Suspense>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`${action} text-destructive`}
          disabled={disabled}
          onClick={() => {
            setError("");
            setConfirm(true);
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Supprimer
        </button>
        <button
          type="button"
          className="flex min-h-11 items-center justify-center rounded-full bg-active px-4 py-2 text-sm font-semibold text-active-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
          disabled={disabled}
          onClick={save}
        >
          Enregistrer
        </button>
      </div>
      {confirm && (
        <dialog
          ref={dialog}
          aria-labelledby={`${id}-delete`}
          onCancel={(event) => {
            event.preventDefault();
            setConfirm(false);
          }}
          className="m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-xl border border-border bg-background p-5 text-foreground shadow-float backdrop:bg-background/80"
        >
          <h2 id={`${id}-delete`} className="text-lg font-semibold">
            Supprimer cette prise ?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {label} · {when.day} à {when.time}
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={action} autoFocus onClick={() => setConfirm(false)}>
              Non
            </button>
            <button
              type="button"
              className={`${action} text-destructive`}
              disabled={disabled}
              onClick={() => {
                const failure = onDelete(entry.id);
                if (failure) setError(failure);
              }}
            >
              Oui
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}

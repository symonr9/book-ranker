import { useState } from 'preact/hooks';

/** The candidate designs. Once one is chosen, DEFAULT_LOOK is set to it and the picker is turned off. */
export const LOOKS = [
  { id: 'timetable', name: 'Timetable' },
  { id: 'atlas', name: 'Night atlas' },
  { id: 'bookplate', name: 'Bookplate' },
] as const;
export type Look = (typeof LOOKS)[number]['id'];
export const DEFAULT_LOOK: Look = 'timetable';
/** Shown only in preview builds (VITE_DESIGN_PICKER=1). */
export const PICKER = import.meta.env.VITE_DESIGN_PICKER === '1';

export function initialLook(): Look {
  if (!PICKER) return DEFAULT_LOOK;
  try {
    const saved = localStorage.getItem('br-look');
    if (LOOKS.some((l) => l.id === saved)) return saved as Look;
  } catch {
    /* storage blocked: use the default */
  }
  return DEFAULT_LOOK;
}

export function LookPicker() {
  const [look, setLook] = useState<Look>(() => (document.documentElement.dataset.look as Look) ?? DEFAULT_LOOK);
  if (!PICKER) return null;
  const choose = (id: Look) => {
    document.documentElement.dataset.look = id;
    setLook(id);
    try {
      localStorage.setItem('br-look', id);
    } catch {
      /* ignore */
    }
  };
  return (
    <div class="look-picker" role="group" aria-label="Design option">
      <span>Design option:</span>
      {LOOKS.map((l, i) => (
        <button type="button" key={l.id} aria-pressed={look === l.id} onClick={() => choose(l.id)}>
          {String.fromCharCode(65 + i)}. {l.name}
        </button>
      ))}
    </div>
  );
}

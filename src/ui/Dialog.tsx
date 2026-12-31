import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';

/**
 * Native modal <dialog>: the browser gives focus containment, Esc and back-gesture dismissal,
 * an inert page and focus return. No role, aria-modal or focus trap needed.
 */
export function Dialog(props: { open: boolean; title: string; onClose: () => void; children: ComponentChildren; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);
  return (
    <dialog
      ref={ref}
      class={props.wide ? 'wide' : undefined}
      aria-labelledby={titleId}
      // closedby is newer than Safari; without it the dialog still closes on Esc.
      closedby="any"
      onClose={props.onClose}
    >
      <div class="dialog-head">
        <h1 id={titleId}>{props.title}</h1>
        <button type="button" class="icon" aria-label="Close" onClick={() => ref.current?.close()}>
          ✕
        </button>
      </div>
      {props.children}
    </dialog>
  );
}

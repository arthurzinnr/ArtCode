import { useEffect, useRef } from 'react';

/** Confirmação no visual do app. O <dialog> nativo cuida do foco e da tecla Esc. */
export default function ConfirmDialog({ title, message, confirmLabel = 'Excluir', onConfirm, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus?.(); };
  }, []);

  return (
    <dialog ref={ref} className="confirm" aria-labelledby="confirm-title"
      onCancel={(e) => { e.preventDefault(); onCancel(); }}
      onClick={(e) => e.target === ref.current && onCancel()}>
      <div className="confirm-body">
        <h2 id="confirm-title">{title}</h2>
        <p className="muted">{message}</p>
        <div className="confirm-actions">
          <button autoFocus onClick={onCancel}>Cancelar</button>
          <button className="danger" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}

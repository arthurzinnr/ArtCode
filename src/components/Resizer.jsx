/** Barra arrastável. "invert": o painel cresce quando o ponteiro vai para cima/esquerda. */
export default function Resizer({ axis, value, onChange, min, max, invert, label }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const sign = invert ? -1 : 1;

  function start(event) {
    const handle = event.currentTarget;
    const origin = axis === 'x' ? event.clientX : event.clientY;
    handle.setPointerCapture(event.pointerId); // continua funcionando sobre o iframe
    handle.onpointermove = (e) => onChange(clamp(value + sign * ((axis === 'x' ? e.clientX : e.clientY) - origin)));
    handle.onlostpointercapture = () => { handle.onpointermove = null; };
  }

  function onKey(event) {
    const step = { ArrowLeft: -20, ArrowUp: -20, ArrowRight: 20, ArrowDown: 20 }[event.key];
    if (!step) return;
    event.preventDefault();
    onChange(clamp(value + sign * step));
  }

  return (
    <div className={`resizer ${axis}`} role="separator" tabIndex={0} aria-label={label}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
      onPointerDown={start} onKeyDown={onKey} />
  );
}

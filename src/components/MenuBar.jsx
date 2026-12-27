import { useEffect, useState } from 'react';

export default function MenuBar({ menus }) {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (open === null) return;
    const close = (e) => { if (e.type === 'click' || e.key === 'Escape') setOpen(null); };
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', close); };
  }, [open]);

  return (
    <div className="menubar" onClick={(e) => e.stopPropagation()}>
      {menus.map(([title, items]) => (
        <div key={title} className="menubar-item">
          <button aria-haspopup="menu" aria-expanded={open === title} onClick={() => setOpen(open === title ? null : title)}
            onMouseEnter={() => open && setOpen(title)}>{title}</button>
          {open === title && (
            <div className="menu drop-menu" role="menu">
              {items.map((c) => (
                <button key={c.label} role="menuitem" disabled={c.disabled} onClick={() => { setOpen(null); c.run(); }}>
                  {c.label} {c.keys && <kbd>{c.keys}</kbd>}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

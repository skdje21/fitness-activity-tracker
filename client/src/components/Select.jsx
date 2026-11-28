import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';

/* ============================================================
   Select — выпадающий список вместо нативного <select>.

   Нативный контрол нельзя оформить: раскрытый список рисует
   операционная система, и CSS на него не действует. Здесь список —
   обычная разметка, поэтому подчиняется теме целиком.

   onChange вызывается в том же виде, что и у <select>:
   onChange({ target: { value } }) — обработчики на местах не меняются.
   ============================================================ */

// Принимаем и ['Бег', 'Ходьба'], и [{ value, label }]
function normalize(options) {
    return (options || []).map((o) =>
        o !== null && typeof o === 'object'
            ? { value: String(o.value), label: o.label ?? String(o.value) }
            : { value: String(o), label: String(o) }
    );
}

const LIST_MAX = 280;   // максимальная высота списка, px

export default function Select({
    value,
    onChange,
    onBlur,
    options,
    label,
    placeholder = '—',
    className = '',
    disabled = false,
}) {
    const items = normalize(options);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);   // пункт под курсором/кареткой
    const [dropUp, setDropUp] = useState(false);
    const [listStyle, setListStyle] = useState(null);

    const rootRef = useRef(null);
    const listRef = useRef(null);
    const btnRef = useRef(null);
    const typedRef = useRef({ text: '', at: 0 });
    const id = useId();

    const selectedIndex = items.findIndex((o) => o.value === String(value ?? ''));
    const current = selectedIndex >= 0 ? items[selectedIndex] : null;

    // Закрытие по клику мимо списка
    useEffect(() => {
        if (!open) return;
        function onDocDown(e) {
            if (!rootRef.current?.contains(e.target)) setOpen(false);
        }
        document.addEventListener('mousedown', onDocDown);
        return () => document.removeEventListener('mousedown', onDocDown);
    }, [open]);

    // Активный пункт всегда в зоне видимости — важно при навигации стрелками
    useEffect(() => {
        if (!open || active < 0) return;
        listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    function openList() {
        if (disabled) return;
        const r = btnRef.current?.getBoundingClientRect();
        if (r) {
            // Раскрываемся в ту сторону, где больше места, и ограничиваем
            // высоту списка этим местом — чтобы он не уходил за край экрана
            const below = window.innerHeight - r.bottom - 12;
            const above = r.top - 12;
            const up = below < Math.min(LIST_MAX, above);
            setDropUp(up);
            setListStyle({ maxHeight: Math.max(120, Math.min(LIST_MAX, up ? above : below)) });
        }
        setActive(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(true);
    }

    function pick(i) {
        const o = items[i];
        if (!o) return;
        setOpen(false);
        setActive(-1);
        btnRef.current?.focus();
        onChange?.({ target: { value: o.value } });
    }

    // Переход к пункту по первой букве — как в нативном списке
    function typeAhead(char) {
        const now = Date.now();
        const t = typedRef.current;
        t.text = now - t.at > 800 ? char : t.text + char;
        t.at = now;
        const from = t.text.length === 1 ? active + 1 : active;
        const order = items.map((_, i) => (from + i) % items.length);
        const hit = order.find((i) => items[i].label.toLowerCase().startsWith(t.text.toLowerCase()));
        if (hit !== undefined) {
            if (open) setActive(hit);
            else pick(hit);
        }
    }

    function onKeyDown(e) {
        if (disabled) return;

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) { openList(); return; }
            const next = e.key === 'ArrowDown'
                ? Math.min(active + 1, items.length - 1)
                : Math.max(active - 1, 0);
            setActive(next);
            return;
        }
        if (e.key === 'Home' && open) { e.preventDefault(); setActive(0); return; }
        if (e.key === 'End' && open) { e.preventDefault(); setActive(items.length - 1); return; }
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (open) pick(active); else openList();
            return;
        }
        if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); setActive(-1); return; }
        if (e.key === 'Tab' && open) { setOpen(false); setActive(-1); return; }
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) typeAhead(e.key);
    }

    // Уход фокуса за пределы компонента закрывает список и отдаёт onBlur наружу
    function handleBlur(e) {
        if (rootRef.current?.contains(e.relatedTarget)) return;
        setOpen(false);
        setActive(-1);
        onBlur?.(e);
    }

    return (
        <div
            ref={rootRef}
            className={'select' + (dropUp ? ' select--up' : '') + (className ? ' ' + className : '')}
            data-open={open ? 'true' : 'false'}
            onBlur={handleBlur}
        >
            <button
                type="button"
                ref={btnRef}
                id={`${id}-btn`}
                className="select-trigger"
                disabled={disabled}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={`${id}-list`}
                aria-label={label}
                aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
                onClick={() => (open ? (setOpen(false), setActive(-1)) : openList())}
                onKeyDown={onKeyDown}
            >
                <span className={'select-value' + (current ? '' : ' select-value-empty')}>
                    {current ? current.label : placeholder}
                </span>
                <span className="select-caret" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 9l6 6 6-6" />
                    </svg>
                </span>
            </button>

            {open && (
                <ul className="select-list" id={`${id}-list`} role="listbox" ref={listRef} tabIndex={-1} style={listStyle}>
                    {items.map((o, i) => (
                        <li
                            key={o.value}
                            id={`${id}-opt-${i}`}
                            role="option"
                            className="select-option"
                            aria-selected={i === selectedIndex}
                            data-active={i === active ? 'true' : 'false'}
                            onMouseEnter={() => setActive(i)}
                            // Не даём кнопке потерять фокус до того, как отработает клик
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => pick(i)}
                        >
                            <span className="select-option-label">{o.label}</span>
                            {i === selectedIndex && <Icon name="check" size={15} />}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

import { useState } from 'react';

function nf(n) { return Number(n || 0).toLocaleString('ru-RU'); }

const UNITS = { steps: 'шаг.', calories: 'ккал', minutes: 'мин', count: 'рег.' };

/* ============================================================
   SeriesChart — SVG столбчатый график с подсказкой
   ============================================================ */
export function SeriesChart({ data, metric, range, unit }) {
    const [hover, setHover] = useState(null);
    if (!data || data.length === 0) return <p className="subtitle">Нет данных за период</p>;

    // Сверху оставляем больше воздуха, чем снизу: туда всплывает подсказка
    // Подписи оси Y вынесены внутрь области графика, поэтому боковые поля минимальны
    const W = 700, H = 180, PX = 10, PY_TOP = 34, PY_BOT = 22;
    const plotW = W - PX * 2, plotH = H - PY_TOP - PY_BOT;
    const vals = data.map(d => d[metric] || 0);
    const maxVal = Math.max(1, ...vals);
    const barW = Math.max(4, Math.min(24, (plotW / data.length) - 2));

    function formatLabel(d) {
        const s = d.date;
        if (range === '7d' || range === '30d') return s.slice(8) + '.' + s.slice(5, 7);
        return s.slice(5, 7) + '/' + s.slice(8);
    }

    const metricLabel = unit || UNITS[metric] || '';
    const step = Math.max(1, Math.floor(data.length / 8));

    return (
        <div className="series-chart-wrap">
            <svg viewBox={`0 0 ${W} ${H}`} className="series-chart-svg">
                {[0, 0.5, 1].map(f => {
                    const y = PY_TOP + plotH - f * plotH;
                    return (
                        <g key={f}>
                            <line x1={PX} y1={y} x2={W - PX} y2={y} className="chart-grid-line" />
                            {/* Значение подписано над своей линией, слева — так ось не съедает ширину */}
                            {f > 0 && (
                                <text x={PX} y={y - 5} textAnchor="start" className="chart-axis">{nf(Math.round(maxVal * f))}</text>
                            )}
                        </g>
                    );
                })}

                {data.map((d, i) => {
                    const x = PX + (i + 0.5) * (plotW / data.length);
                    const v = d[metric] || 0;
                    const h = (v / maxVal) * plotH;
                    const y = PY_TOP + plotH - h;
                    return (
                        <g key={d.date}
                           onMouseEnter={() => setHover({ i, x, y, v, date: d.date })}
                           onMouseLeave={() => setHover(null)}>
                            <rect
                                x={x - barW / 2} y={y} width={barW} height={Math.max(1, h)}
                                rx={4}
                                className="chart-bar"
                                fill={hover?.i === i ? 'var(--primary)' : 'var(--chart-bar)'}
                            />
                            {i % step === 0 && (
                                <text x={x} y={H - 4} textAnchor="middle" className="chart-axis">{formatLabel(d)}</text>
                            )}
                        </g>
                    );
                })}

                {hover && (() => {
                    // Держим подсказку внутри области графика: у максимального столбца
                    // она иначе уезжает за верхний край, у крайних — за боковые
                    const TW = 140, TH = 26;
                    const tx = Math.min(W - TW / 2 - 2, Math.max(TW / 2 + 2, hover.x));
                    const ty = Math.max(2, hover.y - TH - 10);
                    return (
                        <g style={{ pointerEvents: 'none' }}>
                            <rect x={tx - TW / 2} y={ty} width={TW} height={TH} rx={8} className="chart-tip-box" />
                            <text x={tx} y={ty + 18} textAnchor="middle" className="chart-tip-text">{nf(hover.v)} {metricLabel}</text>
                        </g>
                    );
                })()}
            </svg>
        </div>
    );
}

/* ============================================================
   DonutChart — SVG кольцевая диаграмма
   ============================================================ */
export function DonutChart({ data, colors, centerLabel = 'шагов' }) {
    const [hover, setHover] = useState(null);
    const total = data.reduce((s, d) => s + (d.totalSteps || 0), 0);
    if (total === 0) return null;

    const R = 72, r = 54, cx = 90, cy = 90;
    let startAngle = -Math.PI / 2;

    const slices = data.map((d, i) => {
        const pct = d.totalSteps / total;
        const angle = pct * Math.PI * 2;
        const endAngle = startAngle + angle;
        const largeArc = angle > Math.PI ? 1 : 0;

        const x1o = cx + R * Math.cos(startAngle);
        const y1o = cy + R * Math.sin(startAngle);
        const x2o = cx + R * Math.cos(endAngle);
        const y2o = cy + R * Math.sin(endAngle);
        const x1i = cx + r * Math.cos(endAngle);
        const y1i = cy + r * Math.sin(endAngle);
        const x2i = cx + r * Math.cos(startAngle);
        const y2i = cy + r * Math.sin(startAngle);

        const path = [
            `M ${x1o} ${y1o}`,
            `A ${R} ${R} 0 ${largeArc} 1 ${x2o} ${y2o}`,
            `L ${x1i} ${y1i}`,
            `A ${r} ${r} 0 ${largeArc} 0 ${x2i} ${y2i}`,
            'Z',
        ].join(' ');

        startAngle = endAngle;
        return { path, color: colors[i % colors.length], type: d.type, steps: d.totalSteps, pct: Math.round(pct * 100) };
    });

    return (
        <div className="donut-wrap">
            <svg viewBox="0 0 180 180" className="donut-svg">
                {slices.map((s, i) => (
                    <path
                        key={s.type}
                        d={s.path}
                        fill={s.color}
                        opacity={hover === null || hover === i ? 1 : 0.28}
                        onMouseEnter={() => setHover(i)}
                        onMouseLeave={() => setHover(null)}
                        style={{ transition: 'opacity 0.2s', cursor: 'pointer' }}
                    />
                ))}
                <text x={cx} y={cy - 4} textAnchor="middle" className="donut-center-val" fontSize="17" fontWeight="500">
                    {hover !== null ? `${slices[hover].pct}%` : nf(total)}
                </text>
                <text x={cx} y={cy + 13} textAnchor="middle" className="donut-center-lbl" fontSize="10">
                    {hover !== null ? slices[hover].type : centerLabel}
                </text>
            </svg>
        </div>
    );
}

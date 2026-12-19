import { useEffect, useRef, useState } from 'react';

/**
 * Small SVG line chart: one y-axis, current vs previous period, crosshair + tooltip on hover,
 * optional reversed axis (search position: 1 is best, so it sits at the top).
 *   series: [{ name, color, dashed, points: [{ label, value }] }]  (same length, aligned by index)
 */
export default function LineChart({ series, format = (v) => v, height = 220, invert = false, ariaLabel }) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(800);
  const [hover, setHover] = useState(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = Math.max(0, ...series.map((s) => s.points.length));
  const values = series.flatMap((s) => s.points.map((p) => p.value)).filter((v) => v !== null && v !== undefined && !Number.isNaN(v));
  if (!n || !values.length) return <div ref={wrap} className="chart-empty">No data for this period yet.</div>;

  const pad = { l: 52, r: 16, t: 12, b: 28 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (!invert) lo = Math.min(0, lo);
  if (hi === lo) hi = lo + 1;
  // Search position starts at 1: no 0 tick on a reversed (position) axis.
  const ticks = niceTicks(lo, hi, 4).filter((t, i, all) => !invert || t >= 1 || all.every((u) => u < 1));
  if (invert && ticks[0] > 1 && lo < ticks[0]) ticks.unshift(1);
  lo = ticks[0];
  hi = ticks[ticks.length - 1];
  const x = (i) => pad.l + (n === 1 ? w / 2 : (i / (n - 1)) * w);
  const y = (v) => {
    const t = (v - lo) / (hi - lo);
    return pad.t + (invert ? t : 1 - t) * h;
  };
  const path = (pts) => pts.reduce((d, p, i) => {
    if (p.value === null || p.value === undefined) return d;
    const prevMissing = i === 0 || pts[i - 1].value === null || pts[i - 1].value === undefined;
    return `${d}${prevMissing ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  }, '');
  const labelEvery = Math.max(1, Math.ceil(n / Math.floor(w / 70)));
  const base = series[0].points;

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * width;
    const i = Math.round(((px - pad.l) / w) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div ref={wrap} className="chart">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={pad.l + w} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={pad.l - 8} y={y(t)} className="chart-axis" textAnchor="end" dominantBaseline="middle">{format(t)}</text>
          </g>
        ))}
        {base.map((p, i) => (i % labelEvery === 0 ? (
          <text key={i} x={x(i)} y={height - 8} className="chart-axis" textAnchor="middle">{shortDate(p.label)}</text>
        ) : null))}
        {[...series].reverse().map((s) => (
          <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} className="chart-cross" />
            {series.map((s) => {
              const v = s.points[hover]?.value;
              return v === null || v === undefined ? null : (
                <circle key={s.name} cx={x(hover)} cy={y(v)} r="4" fill={s.color} stroke="var(--panel)" strokeWidth="2" />
              );
            })}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: Math.min(width - 190, Math.max(0, x(hover) + 12)), top: 8 }}>
          {series.map((s) => {
            const p = s.points[hover];
            return p ? (
              <div key={s.name} className="chart-tip-row">
                <span className="chart-key" style={{ borderColor: s.color, borderStyle: s.dashed ? 'dashed' : 'solid' }} />
                <span className="chart-tip-date">{p.label}</span>
                <strong>{p.value === null || p.value === undefined ? '—' : format(p.value)}</strong>
              </div>
            ) : null;
          })}
        </div>
      )}
      <div className="chart-foot">
        {series.length > 1 && (
          <div className="chart-legend">
            {series.map((s) => (
              <span key={s.name}><span className="chart-key" style={{ borderColor: s.color, borderStyle: s.dashed ? 'dashed' : 'solid' }} />{s.name}</span>
            ))}
          </div>
        )}
        {invert && <span className="hint">Lower is better: position 1 is the top result.</span>}
        <button type="button" className="link-btn" onClick={() => setShowTable((v) => !v)}>{showTable ? 'Hide table' : 'Show as table'}</button>
      </div>
      {showTable && (
        <div className="chart-table">
          <table>
            <thead><tr>{series.map((s) => <th key={s.name} colSpan="2">{s.name}</th>)}</tr></thead>
            <tbody>
              {base.map((_, i) => (
                <tr key={i}>
                  {series.map((s) => {
                    const p = s.points[i];
                    return [<td key={`${s.name}d`}>{p?.label || ''}</td>, <td key={`${s.name}v`}>{p && p.value !== null && p.value !== undefined ? format(p.value) : '—'}</td>];
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function shortDate(s) {
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function niceTicks(lo, hi, count) {
  const span = hi - lo;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || raw;
  const start = Math.floor(lo / step) * step;
  const out = [];
  for (let v = start; v <= hi + step * 0.001; v += step) out.push(Number(v.toFixed(10)));
  if (out[out.length - 1] < hi) out.push(Number((out[out.length - 1] + step).toFixed(10)));
  return out;
}

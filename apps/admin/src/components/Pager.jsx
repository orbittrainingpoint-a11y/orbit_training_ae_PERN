/** Page controls: "1–25 of 3,524", first/previous/numbers/next/last, and rows per page. */
export default function Pager({ page, pages, total, pageSize, onPage, onPageSize, sizes = [10, 25, 50, 100] }) {
  if (!total) return null;
  // Changing page brings the top of the list back into view, so nobody has to scroll up again.
  const go = (n, e) => { onPage(n); const card = e.currentTarget.closest('.card'); if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' }); };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums = [];
  for (let n = Math.max(1, page - 2); n <= Math.min(pages, page + 2); n += 1) nums.push(n);
  return (
    <nav className="pager" aria-label="Pages">
      <span className="hint">{from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}</span>
      <div className="pager-btns">
        <button type="button" onClick={(e) => go(1, e)} disabled={page <= 1} aria-label="First page">«</button>
        <button type="button" onClick={(e) => go(page - 1, e)} disabled={page <= 1} aria-label="Previous page">‹</button>
        {nums[0] > 1 && <span className="hint">…</span>}
        {nums.map((n) => (
          <button key={n} type="button" className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={(e) => go(n, e)}>{n}</button>
        ))}
        {nums[nums.length - 1] < pages && <span className="hint">…</span>}
        <button type="button" onClick={(e) => go(page + 1, e)} disabled={page >= pages} aria-label="Next page">›</button>
        <button type="button" onClick={(e) => go(pages, e)} disabled={page >= pages} aria-label="Last page">»</button>
      </div>
      {onPageSize && (
        <label className="hint">
          Rows{' '}
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
            {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
    </nav>
  );
}

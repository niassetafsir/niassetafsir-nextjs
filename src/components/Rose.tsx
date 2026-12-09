/**
 * The eight-petalled rosette that marks an āya's end in West African
 * Qurʾāns, drawn here, with its number inside.
 */
export default function Rose({ n, size = 34 }: { n: number | string; size?: number }) {
  const label = typeof n === 'number' ? n.toLocaleString('ar-EG') : n;
  return (
    <span className="folio-rose" style={{ width: size, height: size }} aria-label={String(n)}>
      <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden>
        <circle cx="17" cy="17" r="11" fill="none" stroke="currentColor" strokeWidth="1.3" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
          <ellipse key={a} cx="17" cy="4.5" rx="2.6" ry="3.6" transform={`rotate(${a} 17 17)`} fill="currentColor" />
        ))}
      </svg>
      <span className="folio-rose-n">{label}</span>
    </span>
  );
}

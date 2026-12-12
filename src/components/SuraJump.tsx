'use client';

// "Go to sūra" for a page of collapsed sūra sections (<details id="sura-N">):
// opens the chosen sūra and scrolls to it.
export default function SuraJump({ suras }: { suras: { id: number; name: string; count: number }[] }) {
  return (
    <label className="flex items-center gap-2 mb-4 font-english text-[13px]" dir="ltr"
      style={{ color: 'var(--body-sub, rgba(255,255,255,0.7))' }}>
      Go to
      <select
        defaultValue=""
        onChange={e => {
          const el = document.getElementById(`sura-${e.target.value}`) as HTMLDetailsElement | null;
          if (!el) return;
          el.open = true;
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        className="min-w-0 flex-1 max-w-xs">
        <option value="" disabled>Choose a sūra</option>
        {suras.map(s => <option key={s.id} value={s.id}>{s.id}. {s.name} ({s.count})</option>)}
      </select>
    </label>
  );
}

// The verse of the day's debug panel: how its word is marked to collect, and
// what collecting it does (collectOptions.ts). Changing either changes the verse
// on screen, and Skip to the word goes straight to that step. It opens from a
// dev chip, and starts open where there's room for it beside the verse.

import { useState } from 'react';
import { protoCopy } from './copy';
import { MARKS, setCollect, THENS, useCollectOptions } from './collectOptions';

const copy = (key: string) => protoCopy('verse', key).text.trim();

export function CollectPanel({ onSkip }: { onSkip: () => void }) {
  const [open, setOpen] = useState(() => window.matchMedia?.('(min-width: 64rem)').matches ?? false);
  const { mark, then } = useCollectOptions();
  return (
    <>
      {open && (
        <section className="votd-panel" aria-label={copy('panel')} data-testid="votd-panel">
          <Choice label={copy('panel-mark')} options={MARKS.map((m) => ({ id: m, name: copy(`mark-${m}`), on: m === mark, pick: () => setCollect({ mark: m }) }))} />
          <Choice label={copy('panel-then')} options={THENS.map((t) => ({ id: t, name: copy(`then-${t}`), on: t === then, pick: () => setCollect({ then: t }) }))} />
          <button type="button" className="votd-panel-skip" data-testid="votd-skip" onClick={onSkip}>
            {copy('panel-skip')}
          </button>
        </section>
      )}
      <button type="button" className={`dev-chip votd-panel-chip ${open ? 'on' : ''}`} aria-expanded={open} data-testid="votd-panel-toggle" onClick={() => setOpen(!open)}>
        {copy('panel')}
      </button>
    </>
  );
}

function Choice({ label, options }: { label: string; options: { id: string; name: string; on: boolean; pick: () => void }[] }) {
  return (
    <div role="group" aria-label={label}>
      <p className="votd-panel-label">{label}</p>
      {options.map((o) => (
        // Buttons rather than radios, whose arrow keys would take the verse's own →.
        <button key={o.id} type="button" className="votd-panel-option" aria-pressed={o.on} data-option={o.id} onClick={o.pick}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

// What the Practice tab wears while the Bible reader is new: a blue dot until
// Practice is opened, and one time in five that a page opens, a tooltip under it.

import { useState } from 'react';
import { rollTooltip } from '../../engine/readerNews';
import { say } from './parts';

/** `page`: the address showing. Another one is another page, and another roll. */
export function ReaderTabNews({ page }: { page: string }) {
  const [rolled, setRolled] = useState(() => ({ page, tip: rollTooltip() }));
  if (rolled.page !== page) setRolled({ page, tip: rollTooltip() });
  return (
    <>
      <span className="tab-dot" data-testid="reader-dot" />
      {rolled.tip ? (
        <span className="tab-tip" role="status" data-testid="reader-tip">
          {say('reader.new-title')}
        </span>
      ) : (
        <span className="visually-hidden">{say('reader.new-title')}</span>
      )}
    </>
  );
}

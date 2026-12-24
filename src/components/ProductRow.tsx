import type { Product, Verdict } from '../types';
import { pretty } from '../lib/pretty';

interface Props {
  product: Product;
  verdict: Verdict;
  note?: string;
  onOpen: () => void;
}

export function verdictLabel(v: Verdict): string {
  switch (v.status) {
    case 'safe':
      return 'Safe';
    case 'unsafe': {
      // Name the bad ingredient as it appears on the label.
      const bad = v.matches.flatMap((m) => m.ingredients);
      return bad.length === 1 ? pretty(bad[0]) : `${pretty(bad[0])} +${bad.length - 1}`;
    }
    case 'unknown':
      return 'No ingredients';
    case 'unchecked':
      return 'Not checked';
  }
}

export function ProductRow({ product, verdict, note, onOpen }: Props) {
  return (
    <li>
      <button type="button" className={`row row-${verdict.status}`} onClick={onOpen}>
        <span className="row-text">
          <span className="row-brand">{product.brand}</span>
          <span className="row-name">{product.name}</span>
          {note && <span className="row-note">{note}</span>}
        </span>
        <span className={`pill pill-${verdict.status}`}>{verdictLabel(verdict)}</span>
      </button>
    </li>
  );
}

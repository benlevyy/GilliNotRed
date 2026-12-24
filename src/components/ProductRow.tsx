import type { Product, Verdict } from '../types';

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
    case 'unsafe':
      return v.matches.length === 1 ? v.matches[0].allergen.name : `${v.matches.length} allergens`;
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

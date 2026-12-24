import { useMemo } from 'react';
import { useStore } from '../data/StoreContext';
import { searchProducts } from '../lib/search';
import { sortLabels, sortProducts, type SortOrder } from '../lib/sort';
import { go } from '../lib/router';
import { ProductRow } from '../components/ProductRow';
import { SearchBar } from '../components/SearchBar';
import { GearIcon, GlobeIcon } from '../components/Icons';

export interface HomeState {
  query: string;
  category: string;
  sort: SortOrder;
}

interface Props {
  state: HomeState;
  setState: (s: HomeState) => void;
  onCamera: () => void;
  onSearchOnline: (query: string) => void;
}

export function HomePage({ state, setState, onCamera, onSearchOnline }: Props) {
  const { products, categories, allergens, verdictOf } = useStore();
  const { query, category, sort } = state;
  const q = query.trim();

  const results = useMemo(() => {
    let list = searchProducts(q, products, categories);
    if (category !== 'all') list = list.filter((p) => p.categoryId === category);
    return sortProducts(list, sort, verdictOf);
  }, [q, category, sort, products, categories, verdictOf]);

  const searchOnline = q.length >= 2 && (
    <button type="button" className="online-row" onClick={() => onSearchOnline(q)}>
      <GlobeIcon />
      <span>
        <strong>Search online for “{q}”</strong>
        <span>Finds the product and its ingredients with Google AI</span>
      </span>
    </button>
  );

  return (
    <>
      <header className="masthead">
        <div className="masthead-row">
          <span className="wordmark">GilliNotRed</span>
          <button type="button" className="icon-btn on-brand" onClick={() => go('/settings')} aria-label="Settings">
            <GearIcon />
          </button>
        </div>
        <SearchBar value={query} onChange={(v) => setState({ ...state, query: v })} onCamera={onCamera} />
      </header>

      <div className="chips" role="group" aria-label="Category">
        {[{ id: 'all', name: 'All' }, ...categories].map((c) => (
          <button
            key={c.id}
            type="button"
            className={category === c.id ? 'chip on' : 'chip'}
            aria-pressed={category === c.id}
            onClick={() => setState({ ...state, category: c.id })}
          >
            {c.name}
          </button>
        ))}
      </div>

      <main className="page">
        {allergens.length === 0 && (
          <button type="button" className="notice" onClick={() => go('/settings')}>
            <strong>Add the chemicals you react to</strong>
            <span>Products are checked against your list. Open Settings to add them.</span>
          </button>
        )}

        {products.length > 0 && (
          <div className="list-head">
            <p className="count">
              {results.length} {results.length === 1 ? 'product' : 'products'}
            </p>
            <label className="sort">
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => setState({ ...state, sort: e.target.value as SortOrder })}>
                {(Object.keys(sortLabels) as SortOrder[]).map((k) => (
                  <option key={k} value={k}>
                    {sortLabels[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {products.length === 0 ? (
          <div className="empty">
            <h2>Scan your first product</h2>
            <p>Tap the camera to scan a barcode or take a photo. The product and its ingredients are found online and checked against your allergens.</p>
            <div className="empty-actions">
              <button type="button" className="btn" onClick={onCamera}>Scan a product</button>
            </div>
            {searchOnline}
          </div>
        ) : results.length === 0 ? (
          <>
            <div className="empty compact">
              <h2>Nothing saved matches{q ? ` “${q}”` : ''}</h2>
              {!q && <p>Try another category.</p>}
            </div>
            {searchOnline}
          </>
        ) : (
          <>
            <ul className="rows">
              {results.map((p) => (
                <ProductRow key={p.id} product={p} verdict={verdictOf(p)} note={p.kind} onOpen={() => go(`/product/${p.id}`)} />
              ))}
            </ul>
            {searchOnline}
          </>
        )}

        <p className="add-yourself">
          <button type="button" className="link" onClick={() => go('/new')}>Add a product yourself</button>
        </p>
      </main>
    </>
  );
}

import { CameraIcon, CloseIcon, SearchIcon } from './Icons';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onCamera: () => void;
}

export function SearchBar({ value, onChange, onCamera }: Props) {
  return (
    <div className="searchbar">
      <label className="searchbar-field">
        <SearchIcon />
        <input
          type="search"
          inputMode="search"
          enterKeyHint="search"
          placeholder="Search products, brands, ingredients"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Search products"
        />
        {value && (
          <button type="button" className="icon-btn small" onClick={() => onChange('')} aria-label="Clear search">
            <CloseIcon />
          </button>
        )}
      </label>
      <button type="button" className="camera-btn" onClick={onCamera} aria-label="Scan with camera">
        <CameraIcon />
      </button>
    </div>
  );
}

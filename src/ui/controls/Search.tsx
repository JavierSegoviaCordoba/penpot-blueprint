import { Search as SearchIcon } from 'lucide-react';

export function Search({
  placeholder,
  value,
  onChange,
  onEnter,
  autoFocus,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  autoFocus?: boolean;
}) {
  return (
    <label className="search">
      <SearchIcon />
      <input
        type="search"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && onEnter?.()}
      />
    </label>
  );
}

export const includes = (text: string, search: string) =>
  text.toLowerCase().includes(search.trim().toLowerCase());

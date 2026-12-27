import type { ReactNode } from 'react';

export interface Option<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

/** A few choices, all in sight. */
export function Segments<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T | undefined;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segments">
      {options.map((option) => (
        <button
          key={option.value}
          aria-pressed={option.value === value}
          onClick={() => option.value !== value && onChange(option.value)}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

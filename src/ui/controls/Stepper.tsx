import { Minus, Plus } from 'lucide-react';

export function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label="Less" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus />
      </button>
      <output>{value}</output>
      <button aria-label="More" onClick={() => onChange(value + 1)}>
        <Plus />
      </button>
    </div>
  );
}

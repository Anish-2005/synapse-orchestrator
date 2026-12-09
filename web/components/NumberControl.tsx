"use client";

import { IconMinus, IconPlus } from "./icons";

interface NumberControlProps {
  id: string;
  label: string;
  value: string;
  min: number;
  max: number;
  disabled: boolean;
  onValueChange: (value: string) => void;
}

export function NumberControl({ id, label, value, min, max, disabled, onValueChange }: NumberControlProps) {
  const number = value === "" ? null : Number(value);

  function step(direction: -1 | 1) {
    const next = number === null ? min : direction === 1 ? Math.floor(number) + 1 : Math.ceil(number) - 1;
    onValueChange(String(Math.min(max, Math.max(min, next))));
  }

  return (
    <div className="control-frame number-control">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        disabled={disabled}
        required
      />
      <div className="number-steps">
        <button type="button" tabIndex={-1} className="control-action" aria-label={`Decrease ${label}`}
          disabled={disabled || (number !== null && number <= min)} onClick={() => step(-1)}>
          <IconMinus width={15} height={15} />
        </button>
        <button type="button" tabIndex={-1} className="control-action" aria-label={`Increase ${label}`}
          disabled={disabled || (number !== null && number >= max)} onClick={() => step(1)}>
          <IconPlus width={15} height={15} />
        </button>
      </div>
    </div>
  );
}

'use client';

import { ChevronDown } from 'lucide-react';
import { Menu, type MenuOption } from './menu';
import { PopButton } from './popover';

/** Dropdown. Pengganti <select> bawaan: daftarnya digambar halaman ini, jadi sama di semua browser dan tema. */
export function Select({
  value,
  onValueChange,
  options,
  ariaLabel,
  className = '',
}: {
  value: string;
  onValueChange: (v: string) => void;
  options: MenuOption[];
  ariaLabel: string;
  className?: string;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <PopButton
      popup="menu"
      className={`isian menu ${className}`}
      aria-label={`${ariaLabel}: ${selected?.label ?? 'Pilih'}`}
      content={(p) => <Menu {...p} label={ariaLabel} options={options} value={value} onPick={onValueChange} />}
    >
      <span className="terpilih">
        {selected?.icon}
        <span>{selected?.label ?? 'Pilih'}</span>
      </span>
      <ChevronDown className="ic" aria-hidden />
    </PopButton>
  );
}

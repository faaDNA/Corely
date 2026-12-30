'use client';

import type { ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

export interface SelectOption {
  value: string;
  label: string;
  /** Tanda kecil di depan label, mis. kotak warna proyek. */
  icon?: ReactNode;
  /** Keterangan di kanan, mis. tenggat proyek. */
  hint?: string;
}

/** Menu pilihan. Pengganti <select> bawaan: daftarnya digambar halaman ini, jadi sama di semua browser dan tema. */
export function Select({
  value,
  onValueChange,
  options,
  ariaLabel,
  id,
}: {
  value: string;
  onValueChange: (v: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  id?: string;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger id={id} aria-label={ariaLabel && `${ariaLabel}: ${selected?.label ?? 'Pilih'}`} className="isian menu">
        <span className="terpilih">
          {selected?.icon}
          <span>{selected?.label ?? 'Pilih'}</span>
        </span>
        <ChevronDown className="ic" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={6} collisionPadding={8} align="start" className="menu-isi">
          <DropdownMenu.RadioGroup value={value} onValueChange={onValueChange}>
            {options.map((o) => (
              <DropdownMenu.RadioItem key={o.value} value={o.value}>
                {o.icon}
                <span className="nama-pilihan">{o.label}</span>
                {o.hint && <small>{o.hint}</small>}
                <DropdownMenu.ItemIndicator className="centang">
                  <Check className="ic" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

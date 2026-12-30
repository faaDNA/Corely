'use client';

import { Dialog } from '@/components/dialog';

/** Konfirmasi hapus untuk hal yang tidak bisa diurungkan (proyek, kebiasaan). Tugas/catatan/bookmark memakai "Urungkan". */
export function ConfirmDelete({
  open,
  title,
  description,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <div className="acts putusan">
        <button type="button" className="btn polos" onClick={onClose} data-autofocus>
          Batal
        </button>
        <button type="button" className="btn danger" onClick={onConfirm} style={{ margin: 0 }}>
          Hapus
        </button>
      </div>
    </Dialog>
  );
}

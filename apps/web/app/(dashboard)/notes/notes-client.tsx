"use client";

import { Dialog, DialogDescription, DialogTitle } from "@/components/dialog";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pin, Archive, FileText, Pencil, Trash2 } from "lucide-react";
import { Button, cn } from "@repo/ui";
import type { Note } from "@repo/types";
import { NoteFormModal } from "@/components/notes/note-form-modal";
import { DISCARD_MSG, NoteDetailPanel } from "@/components/notes/note-detail-panel";
import {
  NOTE_CATEGORIES,
  noteCategoryLabel,
  type NoteFormValues,
} from "@/components/notes/note-schema";
import { deleteNote, saveNote, toggleNote } from "./actions";
import { toast } from "@/components/toast";
import { toISO } from "@/lib/calendar-range";
import { Select } from "@/components/select";

export function NotesClient({
  initialNotes,
  initialQ = "",
}: {
  initialNotes: Note[];
  initialQ?: string;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const matchedNote = initialQ
    ? initialNotes.find((n) =>
        n.title.toLowerCase().includes(initialQ.toLowerCase()),
      )
    : null;
  const [selectedId, setSelectedId] = useState(
    matchedNote?.id ?? initialNotes[0]?.id ?? "",
  );
  // Sheet catatan di mobile: overlay penuh, jadi daftar tidak ikut menggulung.
  // ponytail: state lokal saja; deep-link per catatan belum perlu.
  const [sheetOpen, setSheetOpen] = useState(Boolean(matchedNote));
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState("all");
  const [showArchived, setShowArchived] = useState(
    Boolean(matchedNote?.archived),
  );
  const [modal, setModal] = useState<{ open: boolean; initial?: Note | null }>({
    open: false,
  });
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    if (initialQ) {
      setQ(initialQ);
      const m = initialNotes.find((n) =>
        n.title.toLowerCase().includes(initialQ.toLowerCase()),
      );
      if (m) {
        setSelectedId(m.id);
        if (m.archived) setShowArchived(true);
      }
    }
  }, [initialQ, initialNotes]);

  // Sinkron ulang saat server kirim data baru (revalidatePath di server action) — ganti ID sementara dengan UUID asli.
  useEffect(() => {
    setNotes(initialNotes);
    setSelectedId((prev) =>
      initialNotes.some((n) => n.id === prev)
        ? prev
        : (initialNotes[0]?.id ?? ""),
    );
  }, [initialNotes]);

  const visible = useMemo(() => {
    let out = notes.filter((n) => Boolean(n.archived) === showArchived);
    if (category !== "all") out = out.filter((n) => n.category === category);
    if (q) {
      const qq = q.toLowerCase();
      out = out.filter(
        (n) =>
          n.title.toLowerCase().includes(qq) ||
          n.content.toLowerCase().includes(qq) ||
          n.tags?.some((t) => t.includes(qq)),
      );
    }
    return out.sort(
      (a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false),
    );
  }, [notes, q, category, showArchived]);

  // Catatan yang sedang diedit tetap tampil walau filter/pencarian berubah — draft tidak hilang diam-diam.
  const [editingNote, setEditingNote] = useState<{ id: string; dirty: boolean } | null>(null);
  const pinnedByEdit = editingNote ? notes.find((n) => n.id === editingNote.id) : undefined;
  const selected = pinnedByEdit ?? visible.find((n) => n.id === selectedId) ?? visible[0];

  /** true = boleh lanjut (tidak ada draft, atau user setuju membuangnya). */
  function confirmDiscard(): boolean {
    if (!editingNote?.dirty || window.confirm(DISCARD_MSG)) {
      setEditingNote(null);
      return true;
    }
    return false;
  }

  async function handleFormSubmit(values: NoteFormValues) {
    const payload: Note = {
      id: modal.initial?.id ?? `n-${Date.now()}`,
      title: values.title,
      content: modal.initial?.content ?? values.content ?? "",
      category: values.category,
      tags: values.tags
        ? values.tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined,
      pinned: modal.initial?.pinned,
      archived: modal.initial?.archived,
      updatedAt: toISO(new Date()),
    };
    setModal({ open: false });
    const backup = notes;
    const prevSelected = selectedId;
    if (modal.initial)
      setNotes((prev) =>
        prev.map((n) => (n.id === modal.initial!.id ? payload : n)),
      );
    else {
      setNotes((prev) => [payload, ...prev]);
      setSelectedId(payload.id);
    }

    const res = await saveNote(payload);
    if (!res.ok) {
      // Rollback: tanpa ini catatan "hantu" ber-ID sementara tertinggal dan error bila diklik.
      setNotes(backup);
      setSelectedId(prevSelected);
      toast(res.error ?? "Gagal menyimpan catatan.", "error");
      return;
    }
    toast(modal.initial ? "Catatan diperbarui." : "Catatan ditambahkan.");
  }

  /** true = tersimpan di server. State baru diubah setelah ok, supaya draft di panel tidak hilang saat gagal. */
  async function handleInlineSave(id: string, content: string): Promise<boolean> {
    const note = notes.find((n) => n.id === id);
    if (!note) return false;
    const res = await saveNote({ ...note, content });
    if (!res.ok) {
      toast(res.error ?? "Gagal menyimpan isi catatan.", "error");
      return false;
    }
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, content, updatedAt: toISO(new Date()) } : n,
      ),
    );
    return true;
  }

  async function handleToggle(flag: "pinned" | "archived", id: string) {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, [flag]: !n[flag as keyof Note] } : n,
      ),
    );
    const res = await toggleNote(note, flag);
    if (!res.ok) {
      toast(res.error ?? "Gagal memperbarui catatan.", "error");
      setNotes(notes);
      return;
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const id = pendingDelete;
    setPendingDelete(null);
    const backup = notes;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setSheetOpen(false);
    const res = await deleteNote(id);
    if (!res.ok) {
      toast(res.error ?? "Gagal menghapus catatan.", "error");
      setNotes(backup);
      return;
    }
    toast("Catatan dihapus.");
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Catatan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Semua catatan pentingmu, lengkap dengan kategori dan tag.
          </p>
        </div>
        <Button onClick={() => setModal({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Catatan Baru
        </Button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari catatan (judul, isi, tag)..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        <Select
          value={category}
          onValueChange={setCategory}
          ariaLabel="Filter kategori catatan"
          options={[
            { value: "all", label: "Semua Kategori" },
            ...NOTE_CATEGORIES.map((c) => ({ value: c, label: noteCategoryLabel(c) })),
          ]}
          className="px-3 py-2"
        />
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition",
            showArchived
              ? "border-amber-600 bg-amber-600/10 text-amber-600 dark:text-amber-400"
              : "border-slate-300 text-slate-500 hover:border-slate-400 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600",
          )}
        >
          <Archive className="h-3.5 w-3.5" />
          {showArchived ? "Arsip" : "Aktif"}
        </button>
      </div>

      {/* 2-column */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* List */}
        <div className="lg:col-span-2">
          <div className="space-y-2">
            {visible.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40">
                Belum ada catatan di sini.
              </div>
            )}
            {visible.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "rounded-xl border transition",
                  selected?.id === n.id
                    ? "border-blue-600 bg-blue-600/10"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700",
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (n.id !== selected?.id && !confirmDiscard()) return;
                    setSelectedId(n.id);
                    setSheetOpen(true);
                  }}
                  aria-label={`Buka catatan ${n.title}`}
                  className="block w-full p-3 text-left focus:outline-none"
                >
                  <div className="flex items-center gap-2">
                    {n.pinned && (
                      <Pin className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                    )}
                    <p className="flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
                      {n.title}
                    </p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {n.content}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {noteCategoryLabel(n.category)}
                    </span>
                    {n.tags?.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-600 dark:text-purple-400"
                      >
                        #{t}
                      </span>
                    ))}
                    <span className="ml-auto text-[10px] text-slate-600 dark:text-slate-400">
                      {n.updatedAt}
                    </span>
                  </div>
                </button>
                {/* Aksi cepat seluler — di luar button utama jadi markup tetap sah */}
                <div className="flex items-center gap-1 border-t border-slate-200 px-2 py-1 dark:border-slate-800 lg:hidden">
                  <button
                    type="button"
                    aria-label={n.pinned ? `Lepas sematan ${n.title}` : `Sematkan ${n.title}`}
                    onClick={() => handleToggle("pinned", n.id)}
                    className={cn(
                      "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg transition hover:bg-slate-100 dark:hover:bg-slate-800",
                      n.pinned ? "text-amber-500 dark:text-amber-400" : "text-slate-500",
                    )}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={n.archived ? `Keluarkan ${n.title} dari arsip` : `Arsipkan ${n.title}`}
                    onClick={() => handleToggle("archived", n.id)}
                    className={cn(
                      "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg transition hover:bg-slate-100 dark:hover:bg-slate-800",
                      n.archived ? "text-amber-500 dark:text-amber-400" : "text-slate-500",
                    )}
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Ubah judul, kategori, tag ${n.title}`}
                    onClick={() => setModal({ open: true, initial: n })}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${n.title}`}
                    onClick={() => setPendingDelete(n.id)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Editor / preview — mobile: sheet full-screen yang menutupi daftar */}
        <div
          className={cn(
            "lg:col-span-3",
            sheetOpen
              ? "fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-slate-50 p-3 dark:bg-slate-950 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0"
              : "hidden lg:block",
          )}
        >
          {selected ? (
            <NoteDetailPanel
              note={selected}
              onMetaEdit={(n) => setModal({ open: true, initial: n })}
              onDelete={(id) => setPendingDelete(id)}
              onTogglePin={() => handleToggle("pinned", selected.id)}
              onToggleArchive={() => handleToggle("archived", selected.id)}
              onSaveContent={handleInlineSave}
              onEditingChange={setEditingNote}
              onClose={() => setSheetOpen(false)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
              <FileText className="h-8 w-8 text-slate-600" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Pilih catatan dari daftar
              </p>
              <p className="mt-1 text-xs text-slate-500">
                atau buat catatan baru untuk mulai menulis.
              </p>
            </div>
          )}
        </div>
      </div>

      <NoteFormModal
        open={modal.open}
        initial={modal.initial ?? null}
        onSubmit={handleFormSubmit}
        onClose={() => setModal({ open: false })}
      />

      {pendingDelete && (
        <Dialog open onClose={() => setPendingDelete(null)} withDescription>
          <div className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 shadow-2xl">
            <DialogTitle className="text-sm font-semibold text-slate-900 dark:text-white">
              Hapus catatan ini?
            </DialogTitle>
            <DialogDescription className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Tindakan ini tidak bisa dibatalkan.
            </DialogDescription>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPendingDelete(null)}
              >
                Batal
              </Button>
              <Button variant="danger" size="sm" onClick={confirmDelete}>
                Hapus
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

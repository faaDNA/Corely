'use client';

import { ExternalLink } from 'lucide-react';
import type { Bookmark } from '@repo/types';
import { DetailInput, DetailNotes, DetailPanel, DetailRow, DetailTitle, useAutosave } from '@/components/detail-panel';
import { PopButton } from '@/components/popover';
import { TagField } from '@/components/tag-field';
import { toLink } from '@/lib/link';
import { bookmarkCategoryLabel } from './bookmark-schema';
import { CategoryMenu } from './category-menu';

/** Rincian bookmark. Semua isinya tersimpan sendiri. */
export function BookmarkDetail({
  bookmark,
  used,
  onSave,
  onDelete,
  onClose,
}: {
  bookmark: Bookmark;
  used: [string, number][];
  onSave: (b: Bookmark) => Promise<string | undefined>;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { status, change, flush } = useAutosave(bookmark, onSave);
  const label = bookmarkCategoryLabel(bookmark.category);
  return (
    <DetailPanel
      id={bookmark.id}
      name="bookmark"
      status={status}
      onRetry={flush}
      onClose={onClose}
      onDelete={() => {
        void flush();
        onDelete();
      }}
      top={
        <a className="btn polos" href={bookmark.url} target="_blank" rel="noreferrer">
          <ExternalLink className="ic" aria-hidden />
          Buka tautan
        </a>
      }
    >
      <DetailTitle label="Judul" value={bookmark.title} onChange={(title) => change({ title })} />
      <dl>
        <DetailInput id="r-url" label="Tautan" placeholder="Tempel tautan" inputMode="url" value={bookmark.url} check={toLink} onChange={(url) => change({ url })} />
        <DetailRow label="Kategori">
          <PopButton
            popup="dialog"
            className="nilai"
            aria-label={`Kategori ${label}, ganti`}
            content={(p) => <CategoryMenu {...p} value={bookmark.category} used={used} onPick={(category) => change({ category }, true)} />}
          >
            {label}
          </PopButton>
        </DetailRow>
        <DetailRow label="Tag" htmlFor={`tag-${bookmark.id}`}>
          <TagField id={`tag-${bookmark.id}`} kind="bookmarks" tags={bookmark.tags ?? []} onChange={(tags) => change({ tags }, true)} />
        </DetailRow>
      </dl>
      <DetailNotes value={bookmark.description ?? ''} max={300} placeholder="Buat apa tautan ini" onChange={(v) => change({ description: v || undefined })} />
    </DetailPanel>
  );
}

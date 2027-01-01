/** Batas isi catatan di editor. */
export const NOTE_MAX = 5000;

const plain = (content: string) =>
  content
    .replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Cuplikan untuk daftar: tanda Markdown dibuang. */
export const notePeek = (content: string) => plain(content.slice(0, 400)).slice(0, 160);

/** Tanpa judul: baris pertama isinya jadi judul. */
export const noteTitle = (title: string, content: string) =>
  title.trim() || plain(content.trim().split('\n')[0].slice(0, 400)).slice(0, 60).trim() || 'Tanpa judul';

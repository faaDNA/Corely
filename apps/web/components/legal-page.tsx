import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Logo } from './logo';

const EMAIL = 'daffa.n.a184@gmail.com';

export function ContactLink() {
  return (
    <a className="link" href={`mailto:${EMAIL}`}>
      {EMAIL}
    </a>
  );
}

/** Kerangka Kebijakan Privasi dan Syarat Layanan: ringkasan tiga baris, daftar isi, lalu naskahnya. */
export function LegalPage({
  title,
  summary,
  sections,
  other,
}: {
  title: string;
  summary: [LucideIcon, string][];
  /** Judul bab, lalu paragrafnya. */
  sections: [string, ...ReactNode[]][];
  other: { href: string; label: string };
}) {
  return (
    <>
      <header className="kop">
        <Link className="brand" href="/">
          <Logo />
        </Link>
        <Link className="btn polos" href="/">
          Kembali ke beranda
        </Link>
      </header>
      <main className="naskah">
        <h1>{title}</h1>
        <p className="muted">Terakhir diperbarui: Oktober 2026</p>
        <ul className="ringkasan" aria-label="Singkatnya">
          {summary.map(([Icon, text]) => (
            <li key={text} className="blok pucat">
              <Icon className="ic" aria-hidden />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <div className="naskah-isi">
          <nav aria-label="Daftar isi">
            <ol>
              {sections.map(([heading], i) => (
                <li key={heading}>
                  <a href={`#b${i + 1}`}>{heading}</a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="lembar">
            {sections.map(([heading, ...paragraphs], i) => (
              <section key={heading} id={`b${i + 1}`}>
                <h2>
                  {i + 1}. {heading}
                </h2>
                {paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </main>
      <footer className="ekor">
        <span>© 2026 Corely</span>
        <Link href={other.href}>{other.label}</Link>
        <Link href="/login">Masuk</Link>
      </footer>
    </>
  );
}

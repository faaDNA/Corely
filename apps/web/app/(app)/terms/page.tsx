import { Info, NotebookPen, User } from 'lucide-react';
import { ContactLink, LegalPage } from '@/components/legal-page';

export const metadata = { title: 'Syarat Layanan' };

export default function TermsPage() {
  return (
    <LegalPage
      title="Syarat Layanan"
      other={{ href: '/privacy', label: 'Kebijakan Privasi' }}
      summary={[
        [User, 'Satu akun untuk pemakaian pribadi.'],
        [NotebookPen, 'Yang kamu tulis tetap milikmu.'],
        [Info, 'Layanan disediakan apa adanya.'],
      ]}
      sections={[
        [
          'Layanan',
          'Corely adalah aplikasi produktivitas pribadi: pengelolaan tugas, proyek, catatan, bookmark, kebiasaan, kalender, analitik, dan pengingat lewat notifikasi browser.',
          'Layanan disediakan apa adanya dan bisa berubah tanpa pemberitahuan.',
        ],
        [
          'Akun',
          'Kamu bertanggung jawab menjaga kerahasiaan email dan password akunmu. Satu akun untuk penggunaan pribadi.',
          'Gunakan email aktif, karena dibutuhkan untuk memulihkan akun kalau lupa password.',
        ],
        [
          'Penggunaan yang dilarang',
          'Dilarang menyalahgunakan layanan: mengakses data pengguna lain, mengganggu infrastruktur, atau memakai aplikasi untuk kegiatan yang melanggar hukum.',
          'Pelanggaran bisa berujung penangguhan atau penghapusan akun.',
        ],
        [
          'Datamu',
          'Semua konten yang kamu buat adalah milikmu. Penghapusan item mengikuti kebijakan retensi aplikasi. Kalau akun dihapus, seluruh datanya ikut terhapus.',
        ],
        [
          'Batasan tanggung jawab',
          'Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kehilangan data atau kerugian akibat penggunaan layanan, termasuk kegagalan layanan pihak ketiga (hosting, autentikasi, notifikasi).',
        ],
        [
          'Kontak',
          <>
            Pertanyaan soal syarat ini: kirim email ke <ContactLink />.
          </>,
        ],
      ]}
    />
  );
}

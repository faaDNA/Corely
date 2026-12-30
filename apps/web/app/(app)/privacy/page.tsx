import { CircleOff, Lock, Trash2 } from 'lucide-react';
import { ContactLink, LegalPage } from '@/components/legal-page';

export const metadata = { title: 'Kebijakan Privasi' };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      other={{ href: '/terms', label: 'Syarat Layanan' }}
      summary={[
        [Lock, 'Datamu hanya bisa dibuka lewat akunmu.'],
        [CircleOff, 'Tidak dijual, tidak dibagikan untuk iklan.'],
        [Trash2, 'Akun dan isinya bisa diminta untuk dihapus.'],
      ]}
      sections={[
        [
          'Data yang kami kumpulkan',
          'Saat kamu mendaftar atau masuk, dengan email dan password atau dengan Google, kami menyimpan nama, nama panggilan, dan alamat emailmu.',
          'Semua yang kamu buat di aplikasi (tugas, proyek, catatan, bookmark, kebiasaan) tersimpan di database dan hanya bisa diakses oleh akunmu sendiri.',
        ],
        [
          'Penggunaan data',
          'Data dipakai semata-mata untuk menjalankan fitur aplikasi: menampilkan dashboard, mengirim pengingat tenggat lewat notifikasi browser, dan menghitung statistik pribadimu.',
          'Kami tidak menjual, menyewakan, atau membagikan data pribadimu ke pihak ketiga untuk iklan.',
        ],
        [
          'Layanan pihak ketiga',
          'Proses masuk dan penyimpanan data memakai Supabase. Masuk dengan Google memakai OAuth Google. Kami hanya menerima profil dasar (nama dan email) yang kamu setujui di layar izin Google.',
          'Notifikasi browser memakai Web Push standar. Token langganan perangkat tersimpan di akunmu dan bisa dihapus kapan saja lewat tombol notifikasi.',
        ],
        [
          'Penyimpanan dan keamanan',
          'Data tersimpan di infrastruktur Supabase, dan akses tiap pengguna dipisah. Item yang kamu hapus disembunyikan lebih dulu, lalu terhapus permanen mengikuti kebijakan retensi aplikasi.',
        ],
        [
          'Hakmu',
          'Kamu bisa mengubah profil dan password di halaman Pengaturan, mematikan notifikasi per perangkat, dan meminta penghapusan akun beserta seluruh datanya dengan menghubungi kami.',
        ],
        [
          'Kontak',
          <>
            Pertanyaan soal kebijakan ini: kirim email ke <ContactLink />.
          </>,
        ],
      ]}
    />
  );
}

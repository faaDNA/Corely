/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@repo/ui', '@repo/types'],
  // App tidak memakai next/image. Mematikan optimizer → /_next/image 404, menutup permukaan
  // serangan RCE Image Optimization (diperbaiki baru di Next 15.5.28; Next 14 tak dipatch lagi).
  // ponytail: hapus saat migrasi ke Next 15.
  images: { unoptimized: true },
  // Impor barrel (lucide-react, @repo/ui) di-cetak baris vs satu per-ikon → bundle lebih ramping
  experimental: {
    optimizePackageImports: ['lucide-react', '@repo/ui'],
  },
};

module.exports = nextConfig;
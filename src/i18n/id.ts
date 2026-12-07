// All UI text lives here (Indonesian). Components must not hard-code user-facing strings.
export const id = {
  appName: 'Pemesanan Terapi',
  home: {
    subtitle: 'Prototipe sedang dibangun. Halaman ini hanya memastikan aplikasi berhasil dipasang.',
    checkStatus: 'Cek status',
  },
  health: {
    title: 'Status aplikasi',
    running: 'Aplikasi berjalan',
    supabase: 'Supabase',
    supabaseConfigured: 'terkonfigurasi',
    supabaseMissing: 'belum dikonfigurasi',
    demoMode: 'Mode demo',
    on: 'aktif',
    off: 'nonaktif',
    back: 'Kembali',
  },
  notFound: {
    title: 'Halaman tidak ditemukan',
    back: 'Kembali ke beranda',
  },
} as const;

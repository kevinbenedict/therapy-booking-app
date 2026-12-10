// All UI text lives here (Indonesian). Components must not hard-code user-facing strings.
export const id = {
  appName: 'Pemesanan Terapi',
  common: {
    loading: 'Memuat…',
  },
  auth: {
    loginTitle: 'Masuk',
    loginSubtitle: 'Masuk untuk memesan atau mengelola janji temu.',
    signupTitle: 'Buat akun',
    signupSubtitle: 'Daftar sebagai klien untuk memesan sesi terapi.',
    name: 'Nama lengkap',
    email: 'Email',
    password: 'Kata sandi',
    login: 'Masuk',
    signup: 'Daftar',
    submitting: 'Memproses…',
    noAccount: 'Belum punya akun?',
    hasAccount: 'Sudah punya akun?',
    logout: 'Keluar',
    validation: {
      nameRequired: 'Nama wajib diisi.',
      emailInvalid: 'Masukkan alamat email yang valid.',
      passwordRequired: 'Kata sandi wajib diisi.',
      passwordShort: 'Kata sandi minimal 8 karakter.',
    },
    errors: {
      invalidCredentials: 'Email atau kata sandi salah.',
      emailTaken: 'Email ini sudah terdaftar. Silakan masuk.',
      weakPassword: 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter.',
      rateLimited: 'Terlalu banyak percobaan. Silakan coba lagi nanti.',
      confirmationRequired:
        'Akun dibuat, tetapi konfirmasi email masih aktif di Supabase. Nonaktifkan konfirmasi email untuk prototipe ini.',
      generic: 'Terjadi kesalahan. Silakan coba lagi.',
    },
  },
  profileError: {
    title: 'Profil tidak dapat dimuat',
    body: 'Silakan keluar lalu masuk kembali.',
  },
  clientHome: {
    title: 'Beranda klien',
    greeting: (name: string) => `Halo, ${name}.`,
    placeholder: 'Pemesanan akan tersedia pada tahap berikutnya.',
  },
  therapistHome: {
    title: 'Beranda terapis',
    greeting: (name: string) => `Halo, ${name}.`,
    placeholder: 'Jadwal dan janji temu akan tersedia pada tahap berikutnya.',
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

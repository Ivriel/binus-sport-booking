/**
 * Penanda aktivasi pertama (JIT provisioning UC-01). Modul murni agar bisa dipakai
 * Server Action (menulis) maupun Client Component (membaca lalu menghapus).
 *
 * Cookie hanya berisi `userId` akun baru (bukan rahasia) dan berumur 5 menit; portal
 * menampilkan toast berisi BINUS ID dari sesi server hanya bila `userId` cocok.
 */
export const FIRST_LOGIN_COOKIE = "binus_first_login";
export const FIRST_LOGIN_TTL_SECONDS = 5 * 60;

import { db } from "../db";
import { users, sessions } from "../db/schema";
import { eq } from "drizzle-orm";

export interface RegisterUserData {
  name: string;
  email: string;
  password: string;
}

/**
 * Mendaftarkan (registrasi) pengguna baru ke dalam database.
 * 
 * Fungsi ini bertugas untuk:
 * 1. Memeriksa apakah alamat email yang diinput sudah terdaftar sebelumnya di database untuk mencegah duplikasi akun.
 * 2. Melakukan enkripsi (hashing) password menggunakan algoritma bcrypt (via Bun.password.hash) demi keamanan.
 * 3. Menyimpan data pengguna baru (nama, email, dan password yang sudah di-hash) ke tabel `users`.
 *
 * @param data Objek berisi data pendaftaran pengguna (`name`, `email`, dan `password`).
 * @returns Objek `{ success: true }` jika proses pendaftaran berhasil.
 * @throws Error("Email Sudah Terdaftar") jika email sudah terpakai oleh pengguna lain.
 */
export async function registerUserService(data: RegisterUserData) {
  // 1. Cek apakah email sudah terdaftar
  const existingUsers = await db
    .select()
    .from(users)
    .where(eq(users.email, data.email));

  if (existingUsers.length > 0) {
    throw new Error("Email Sudah Terdaftar");
  }

  // 2. Hash password menggunakan bcrypt bawaan Bun
  const hashedPassword = await Bun.password.hash(data.password, {
    algorithm: "bcrypt",
    cost: 10,
  });

  // 3. Simpan data user baru ke database
  await db.insert(users).values({
    name: data.name,
    email: data.email,
    password: hashedPassword,
  });

  return { success: true };
}

/**
 * Memverifikasi kredensial login pengguna dan menghasilkan token sesi (session token) baru.
 * 
 * Fungsi ini bertugas untuk:
 * 1. Mencari data pengguna di database berdasarkan alamat email.
 * 2. Memverifikasi kecocokan password yang dikirim dengan password yang ter-hash di database menggunakan Bun.password.verify.
 * 3. Menghasilkan token sesi unik (UUID) jika kredensial valid.
 * 4. Menyimpan token beserta `userId` ke dalam tabel `sessions`.
 *
 * @param email Alamat email pengguna yang ingin login.
 * @param password Password teks biasa dari pengguna.
 * @returns String UUID (`token`) yang menandakan sesi aktif pengguna.
 * @throws Error("Email atau password salah") jika email tidak ditemukan atau password tidak cocok.
 */
export async function loginUser(email: string, password: string) {
  // 3. Query ke database untuk mencari user berdasarkan input email
  const existingUsers = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  // 4. Jika user tidak ditemukan, lemparkan (throw) error spesifik
  if (existingUsers.length === 0) {
    throw new Error("Email atau password salah");
  }

  const user = existingUsers[0];

  // 5. Jika user ditemukan, lakukan komparasi/verifikasi antara password inputan dengan password di DB
  const isPasswordValid = await Bun.password.verify(password, user.password);

  // 6. Jika komparasi password gagal/tidak cocok, throw error yang SAMA
  if (!isPasswordValid) {
    throw new Error("Email atau password salah");
  }

  // 7. Jika password cocok, generate string unik UUID untuk token
  const token = crypto.randomUUID();

  // 8. Simpan/insert token dan id user ke tabel sessions di database
  await db.insert(sessions).values({
    token: token,
    userId: user.id,
  });

  // 9. Kembalikan token yang baru saja dibuat
  return token;
}

/**
 * Mengambil informasi data profil pengguna saat ini yang sedang login berdasarkan token sesi.
 * 
 * Fungsi ini bertugas untuk:
 * 1. Memeriksa keberadaan dan keabsahan token sesi di dalam tabel `sessions`.
 * 2. Mengambil data akun pengguna dari tabel `users` berdasarkan `userId` yang dikaitkan dengan sesi tersebut.
 * 3. Mengembalikan informasi profil pengguna (tanpa menyertakan password).
 *
 * @param token Token sesi Bearer yang dikirimkan melalui header Authorization.
 * @returns Objek data pengguna (`id`, `name`, `email`, dan `createdAt`).
 * @throws Error("Unauthorized") jika token sesi tidak ditemukan atau pengguna terkait tidak ada di database.
 */
export async function getCurrentUser(token: string) {
  // 1. Cari session di tabel sessions
  const sessionResult = await db
    .select()
    .from(sessions)
    .where(eq(sessions.token, token));

  if (sessionResult.length === 0) {
    throw new Error("Unauthorized");
  }

  const session = sessionResult[0];

  // 2. Cari data user di tabel users berdasarkan userId dari session
  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId));

  if (userResult.length === 0) {
    throw new Error("Unauthorized");
  }

  const user = userResult[0];

  // 3. Kembalikan data user
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

/**
 * Melakukan proses logout pengguna dengan menghapus token sesi aktif dari database.
 * 
 * Fungsi ini bertugas untuk:
 * 1. Menghapus baris sesi yang cocok dengan token di tabel `sessions`.
 * 2. Memastikan bahwa sesi benar-benar terhapus (ada baris yang terpengaruh).
 *
 * @param token Token sesi pengguna yang ingin diakhiri atau dilogout.
 * @returns String `"OK"` jika proses logout berhasil.
 * @throws Error("Unauthorized") jika token tidak sah atau tidak ditemukan di database.
 */
export async function logoutUser(token: string) {
  // Hapus baris session tersebut dari database secara langsung dan dapatkan baris yang terpengaruh
  const [result] = await db.delete(sessions).where(eq(sessions.token, token));

  if (!result || result.affectedRows === 0) {
    throw new Error("Unauthorized");
  }

  return "OK";
}


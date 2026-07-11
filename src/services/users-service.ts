import { db } from "../db";
import { users, sessions } from "../db/schema";
import { eq } from "drizzle-orm";

export interface RegisterUserData {
  name: string;
  email: string;
  password: string;
}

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

export async function logoutUser(token: string) {
  // 1. Cari session di tabel sessions berdasarkan token
  const sessionResult = await db
    .select()
    .from(sessions)
    .where(eq(sessions.token, token));

  if (sessionResult.length === 0) {
    throw new Error("Unauthorized");
  }

  // 2. Hapus baris session tersebut dari database
  await db.delete(sessions).where(eq(sessions.token, token));

  return "OK";
}


import { describe, test, expect, beforeEach } from "bun:test";
import { app } from "../src/app";
import { db } from "../src/db";
import { users, sessions } from "../src/db/schema";
import { eq } from "drizzle-orm";

beforeEach(async () => {
  // Selalu bersihkan tabel yang berkaitan terlebih dahulu
  await db.delete(sessions);
  await db.delete(users);
});

describe("API Registrasi User (POST /api/users)", () => {
  test("1. Skenario Sukses: Pendaftaran berhasil mencetak kembalian status aman ketika diumpankan request body yang valid", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(201);
    const body: any = await response.json();
    expect(body).toEqual({ data: "Ok" });

    // Pastikan data tersimpan di DB
    const dbUsers = await db.select().from(users).where(eq(users.email, "johndoe@example.com"));
    expect(dbUsers.length).toBe(1);
    expect(dbUsers[0]!.name).toBe("John Doe");
  });

  test("2. Skenario Gagal (Parameter Kosong/Hilang): Validasi menanggapi tangkisan 400 Bad Request saat body ada parameter properti esensialnya yang absen", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // 'name' absen
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(400);
  });

  test("3. Skenario Gagal (Format Invalid): Penolakan dengan peringatan khusus jika format input email sembarangan", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "invalid-email-format",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(400);
  });

  test("4. Skenario Gagal (Konflik Data): Pengujian dengan mendaftarkan alamat email identik untuk kedua kalinya yang menuntut adanya tanggapan peringatan 'Email sudah terdaftar'", async () => {
    // Daftarkan user pertama
    await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    // Coba daftarkan kembali dengan email yang sama
    const response = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Jane Doe",
          email: "johndoe@example.com",
          password: "anotherpassword123",
        }),
      })
    );

    expect(response.status).toBe(400);
    const body: any = await response.json();
    expect(body.message).toBe("Email Sudah Terdaftar");
  });

  test("5. Skenario Gagal (Validasi String Length): Memproyeksikan pelemparan eksekusi HTTP 422 bila field name, email, atau password dieksplorasi dengan string kepanjangan (> 255 karakter) maupun merana di bawah batas (minLength)", async () => {
    // Kasus 1: name terlalu panjang
    const longNameResponse = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "a".repeat(256),
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );
    expect(longNameResponse.status).toBe(422);

    // Kasus 2: password terlalu pendek (di bawah minLength: 6)
    const shortPasswordResponse = await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "123",
        }),
      })
    );
    expect(shortPasswordResponse.status).toBe(422);
  });
});

describe("API Login User (POST /api/users/login)", () => {
  test("1. Skenario Sukses: Autentikasi yang direspons mulus. Menerima token UUID", async () => {
    // Registrasi dummy terlebih dahulu
    await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    // Pendaratan akun / login
    const response = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(200);
    const body: any = await response.json();
    expect(body.data).toBeDefined();
    expect(typeof body.data).toBe("string");
    // Memastikan token berupa UUID (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
    expect(body.data).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  test("2. Skenario Gagal (Kombinasi Salah): Pelemparan Bad Request / Unauthorized andai sandi yang diinputkan sengaja disalahkan", async () => {
    // Registrasi dummy
    await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    // Login dengan password salah
    const response = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "johndoe@example.com",
          password: "wrongpassword",
        }),
      })
    );

    expect(response.status).toBe(400);
    const body: any = await response.json();
    expect(body.error).toBe("Email atau password salah");
  });

  test("3. Skenario Gagal (User Fiktif): Terjaganya endpoint agar tidak menembus pangkalan data jika email pengguna memang tidak eksis", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "nonexistent@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(400);
    const body: any = await response.json();
    expect(body.error).toBe("Email atau password salah");
  });

  test("4. Skenario Gagal (Pelanggaran Schema): Penolakan schema Elysia bilamana argumennya cacat panjang isian", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "johndoe@example.com",
          password: "a".repeat(256), // password kepanjangan (> 255)
        }),
      })
    );

    expect(response.status).toBe(422);
  });
});

describe("API Get Current User (GET /api/users/current)", () => {
  let token: string;

  beforeEach(async () => {
    // Daftarkan user
    await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    // Login untuk mendapatkan token
    const loginResponse = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );
    const body: any = await loginResponse.json();
    token = body.data;
  });

  test("1. Skenario Sukses: Mengirimkan valid token di header Authorization untuk mengambil profil user", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/current", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    );

    expect(response.status).toBe(200);
    const body: any = await response.json();
    expect(body.data).toBeDefined();
    expect(body.data.name).toBe("John Doe");
    expect(body.data.email).toBe("johndoe@example.com");
  });

  test("2. Skenario Gagal (Ketiadaan Kredensial): Menjegal panggilan jika properti Authorization absen", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/current", {
        method: "GET",
      })
    );

    expect(response.status).toBe(401);
    const body: any = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  test("3. Skenario Gagal (Token Palsu/Kedaluwarsa): Menolak request dengan token asal-asalan", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/current", {
        method: "GET",
        headers: {
          Authorization: "Bearer fake-token-1234",
        },
      })
    );

    expect(response.status).toBe(401);
    const body: any = await response.json();
    expect(body.error).toBe("Unauthorized");
  });
});

describe("API Logout User (DELETE /api/users/logout)", () => {
  let token: string;

  beforeEach(async () => {
    // Daftarkan user
    await app.handle(
      new Request("http://localhost/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "John Doe",
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );

    // Login untuk mendapatkan token
    const loginResponse = await app.handle(
      new Request("http://localhost/api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "johndoe@example.com",
          password: "password123",
        }),
      })
    );
    const body: any = await loginResponse.json();
    token = body.data;
  });

  test("1. Skenario Sukses: Logout berhasil dan memastikan token sesi terhapus dari database", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/logout", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    );

    expect(response.status).toBe(200);
    const body: any = await response.json();
    expect(body).toEqual({ data: "OK" });

    // Pastikan token benar-benar terhapus dari DB
    const sessionResult = await db.select().from(sessions).where(eq(sessions.token, token));
    expect(sessionResult.length).toBe(0);
  });

  test("2. Skenario Gagal (Invalid Token): Menolak logout dengan token tidak valid", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/users/logout", {
        method: "DELETE",
        headers: {
          Authorization: "Bearer invalid-logout-token",
        },
      })
    );

    expect(response.status).toBe(401);
    const body: any = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  test("3. Skenario Gagal (Akses Ganda): Menolak request logout berturut-turut dengan token yang sama", async () => {
    // Logout pertama (Sukses)
    const response1 = await app.handle(
      new Request("http://localhost/api/users/logout", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    );
    expect(response1.status).toBe(200);

    // Logout kedua dengan token yang sama (Harus gagal)
    const response2 = await app.handle(
      new Request("http://localhost/api/users/logout", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    );
    expect(response2.status).toBe(401);
    const body: any = await response2.json();
    expect(body.error).toBe("Unauthorized");
  });
});

import { Elysia, t } from "elysia";
import { registerUserService, loginUser, getCurrentUser, logoutUser } from "../services/users-service";

export const usersRoute = new Elysia({ prefix: "/api/users" })
  .post(
    "/",
    async ({ body, set }) => {
      try {
        await registerUserService(body);
        set.status = 201; // Created
        return {
          data: "Ok",
        };
      } catch (error: any) {
        if (error.message === "Email Sudah Terdaftar") {
          set.status = 400; // Bad Request
          return {
            message: "Email Sudah Terdaftar",
          };
        }
        // Mencegah kebocoran error SQL
        const errorMessage = error.message || "";
        if (errorMessage.includes("Failed query") || errorMessage.includes("sql") || errorMessage.includes("database") || errorMessage.includes("drizzle")) {
          set.status = 500;
          return {
            message: "Terjadi kesalahan pada server",
          };
        }

        set.status = 500; // Internal Server Error
        return {
          message: "Internal Server Error",
        };
      }
    },
    {
      body: t.Object({
        name: t.String({ minLength: 3, maxLength: 255 }),
        email: t.String({ format: "email", maxLength: 255 }),
        password: t.String({ minLength: 6, maxLength: 255 }),
      }),
      response: {
        201: t.Object({
          data: t.String({ default: "Ok" }),
        }),
        400: t.Object({
          message: t.String({ default: "Email Sudah Terdaftar" }),
        }),
        500: t.Object({
          message: t.String({ default: "Terjadi kesalahan pada server" }),
        }),
      },
      detail: {
        tags: ["Users"],
        summary: "Registrasi Pengguna Baru",
        description: "Mendaftarkan akun baru dengan validasi nama, format email, dan panjang password.",
      },
    }
  )
  .post(
    "/login",
    async ({ body, set }) => {
      try {
        const token = await loginUser(body.email, body.password);
        return {
          data: token,
        };
      } catch (error: any) {
        if (error.message === "Email atau password salah") {
          set.status = 400; // Bad Request (bisa juga 401)
          return {
            error: "Email atau password salah",
          };
        }

        // Mencegah kebocoran error SQL
        const errorMessage = error.message || "";
        if (errorMessage.includes("Failed query") || errorMessage.includes("sql") || errorMessage.includes("database") || errorMessage.includes("drizzle")) {
          set.status = 500;
          return {
            error: "Terjadi kesalahan pada server",
          };
        }

        set.status = 500;
        return {
          error: "Internal Server Error",
        };
      }
    },
    {
      body: t.Object({
        email: t.String({ format: "email", maxLength: 255 }),
        password: t.String({ minLength: 6, maxLength: 255 }),
      }),
      response: {
        200: t.Object({
          data: t.String({ default: "a1b2c3d4-e5f6-7890-abcd-1234567890ab" }),
        }),
        400: t.Object({
          error: t.String({ default: "Email atau password salah" }),
        }),
        500: t.Object({
          error: t.String({ default: "Terjadi kesalahan pada server" }),
        }),
      },
      detail: {
        tags: ["Users"],
        summary: "Login & Dapatkan Sesi Token",
        description: "Memverifikasi email dan password untuk mendapatkan token sesi Bearer (UUID).",
      },
    }
  )
  // Semua route setelah baris ini membutuhkan autentikasi
  .guard({
    beforeHandle({ headers, set }) {
      const authHeader = headers["authorization"];
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        set.status = 401;
        return {
          error: "Unauthorized",
        };
      }
    },
  })
  .derive(({ headers }) => {
    const authHeader = headers["authorization"] || "";
    const token = authHeader.split(" ")[1] || "";
    return { token };
  })
  .get(
    "/current",
    async ({ token, set }) => {
      try {
        const user = await getCurrentUser(token);

        return {
          data: {
            id: user.id,
            name: user.name,
            email: user.email,
            created_at: user.createdAt,
          },
        };
      } catch (error: any) {
        if (error.message === "Unauthorized") {
          set.status = 401;
          return {
            error: "Unauthorized",
          };
        }
        set.status = 500;
        return {
          error: "Internal Server Error",
        };
      }
    },
    {
      response: {
        200: t.Object({
          data: t.Object({
            id: t.Number({ default: 1 }),
            name: t.String({ default: "Budi Santoso" }),
            email: t.String({ default: "budi@example.com" }),
            created_at: t.Any({ default: "2026-07-13T10:00:00.000Z" }),
          }),
        }),
        401: t.Object({
          error: t.String({ default: "Unauthorized" }),
        }),
        500: t.Object({
          error: t.String({ default: "Internal Server Error" }),
        }),
      },
      detail: {
        tags: ["Users"],
        summary: "Mendapatkan Profil User Saat Ini",
        description: "Mengambil data user yang sedang login berdasarkan Bearer token di header.",
        security: [{ BearerAuth: [] }],
      },
    }
  )
  .delete(
    "/logout",
    async ({ token, set }) => {
      try {
        await logoutUser(token);

        return {
          data: "OK",
        };
      } catch (error: any) {
        if (error.message === "Unauthorized") {
          set.status = 401;
          return {
            error: "Unauthorized",
          };
        }
        set.status = 500;
        return {
          error: "Internal Server Error",
        };
      }
    },
    {
      response: {
        200: t.Object({
          data: t.String({ default: "OK" }),
        }),
        401: t.Object({
          error: t.String({ default: "Unauthorized" }),
        }),
        500: t.Object({
          error: t.String({ default: "Internal Server Error" }),
        }),
      },
      detail: {
        tags: ["Users"],
        summary: "Logout & Hapus Sesi Token",
        description: "Menghapus token sesi aktif dari database.",
        security: [{ BearerAuth: [] }],
      },
    }
  );


import { Elysia } from "elysia";
import { usersRoute } from "./routes/users-route";
import { swagger } from "@elysiajs/swagger";

export const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      let isLengthViolation = false;

      if (error.all && Array.isArray(error.all)) {
        for (const err of error.all) {
          // Periksa tipe validator (minLength / maxLength)
          const validator = (err as any).validator;
          if (
            validator === "minLength" ||
            validator === "maxLength" ||
            validator === "length"
          ) {
            isLengthViolation = true;
            break;
          }

          // Fallback periksa isi pesan error individual
          const msg = err.message ? err.message.toLowerCase() : "";
          if (msg.includes("length") || msg.includes("panjang") || msg.includes("limit")) {
            isLengthViolation = true;
            break;
          }
        }
      }

      if (isLengthViolation) {
        set.status = 422; // Unprocessable Entity
      } else {
        set.status = 400; // Bad Request
      }

      return {
        type: "validation",
        message: error.message,
        errors: error.all,
      };
    }
  })
  .use(
    swagger({
      path: "/swagger",
      documentation: {
        info: {
          title: "🦊 Simple Vibe Coding API",
          version: "1.0.0",
          description:
            "Dokumentasi REST API Manajemen Pengguna berbasis ElysiaJS, Drizzle ORM, dan MySQL.",
        },
        tags: [
          {
            name: "Users",
            description: "Endpoint untuk registrasi, autentikasi, dan manajemen profil pengguna",
          },
        ],
        components: {
          securitySchemes: {
            BearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "UUID/JWT",
              description: "Masukkan token sesi yang didapatkan dari endpoint /api/users/login",
            },
          },
        },
      },
    })
  )
  .use(usersRoute)
  .get("/", () => ({
    status: "ok",
    message: "Welcome to Elysia, Drizzle, & MySQL API Server!",
    timestamp: new Date().toISOString(),
  }));

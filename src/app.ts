import { Elysia } from "elysia";
import { usersRoute } from "./routes/users-route";

export const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      let isLengthViolation = false;

      if (error.all && Array.isArray(error.all)) {
        for (const err of error.all) {
          // Periksa tipe validator (minLength / maxLength)
          if (
            err.validator === "minLength" ||
            err.validator === "maxLength" ||
            err.validator === "length"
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
  .use(usersRoute)
  .get("/", () => ({
    status: "ok",
    message: "Welcome to Elysia, Drizzle, & MySQL API Server!",
    timestamp: new Date().toISOString(),
  }));

import { Elysia, t } from "elysia";
import { registerUserService, loginUser } from "../services/users-service";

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
        set.status = 500; // Internal Server Error
        return {
          message: "Internal Server Error",
        };
      }
    },
    {
      body: t.Object({
        name: t.String(),
        email: t.String({ format: "email" }),
        password: t.String(),
      }),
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
        set.status = 500;
        return {
          error: "Internal Server Error",
        };
      }
    },
    {
      body: t.Object({
        email: t.String({ format: "email" }),
        password: t.String(),
      }),
    }
  );


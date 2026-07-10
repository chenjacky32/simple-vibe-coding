import { Elysia, t } from "elysia";
import { registerUserService } from "../services/users-service";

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
  );

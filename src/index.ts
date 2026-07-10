import { Elysia, t } from "elysia";
import { usersRoute } from "./routes/users-route";

const port = process.env.PORT || 3000;

const app = new Elysia()
  .use(usersRoute)
  .get("/", () => ({
    status: "ok",
    message: "Welcome to Elysia, Drizzle, & MySQL API Server!",
    timestamp: new Date().toISOString(),
  })).listen(port);

console.log(
  `🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`
);

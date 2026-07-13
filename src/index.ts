import { app } from "./app";

const port = process.env.PORT || 3000;

app.listen(port);

console.log(
  `🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`
);

import { app } from "./app.js";

const port = Number(process.env.API_PORT || 4000);
const server = app.listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ level: "info", event: "server.started", port }));
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    console.log(JSON.stringify({ level: "info", event: "server.shutdown", signal }));
    server.close(() => process.exit(0));
  });
}

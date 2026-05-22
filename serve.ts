import express from "express";
import compression from "compression";
import { fileURLToPath } from "node:url";
import { handler as ssrHandler } from "./dist/server/entry.mjs";
import { loadEnv } from "vite";
import { securityHeaders } from "./src/assets/headers.ts";

const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");

const port = Number(env.PORT);

if (isNaN(port)) throw new Error("PORT is not defined in env");

const app = express();

app.use(
  compression({
    /** Disable compression on event-streams */
    filter: (req, res) => {
      const type = res.getHeader("Content-Type");
      if (typeof type === "string" && type.startsWith("text/event-stream")) {
        return false;
      }
      return compression.filter(req, res);
    },
  }),
);

app.use(
  express.static(fileURLToPath(new URL("./dist/client", import.meta.url)), {
    cacheControl: false,
    setHeaders: (res, path) => {
      for (const [name, value] of securityHeaders) {
        res.setHeader(name, value);
      }
      if (path.includes("/client/_astro/")) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      } else {
        res.setHeader("Cache-Control", "public, max-age=86400");
      }
    },
  }),
);

app.use(ssrHandler);

app.listen(port);

console.log(`Server listening on http://localhost:${port}`);

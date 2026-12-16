import "./db/load-env";
import { defineConfig } from "drizzle-kit";
import { getMigrationUrl } from "./db/connection";

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: getMigrationUrl(),
  },
  verbose: true,
  strict: true,
});

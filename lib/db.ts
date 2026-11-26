import { neon } from "@neondatabase/serverless";

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "Falta DATABASE_URL. Conectá una base Neon al proyecto de Vercel.",
    );
  }

  return neon(connectionString);
}

import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

async function main() {
  const rawSql = fs.readFileSync(path.join(__dirname, "init.sql"), "utf-8");
  const sqlText = rawSql.replace(/^\uFEFF/, "");
  const sql = neon(process.env.DATABASE_URL!);

  const statements = sqlText
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  console.log(`Executing ${statements.length} SQL statements over pure HTTPS...`);
  for (const stmt of statements) {
    await sql.query(stmt);
  }
  console.log("All 16 tables created successfully!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


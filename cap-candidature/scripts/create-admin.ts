import "./_env";
import bcrypt from "bcryptjs";
import { pool } from "../src/lib/db";

// Usage : npm run create-admin -- email@exemple.com "Nom complet" 'MotDePasseLong'
async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password || password.length < 12) {
    console.error('Usage : npm run create-admin -- <email> "<nom>" <mot de passe ≥ 12 caractères>');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'admin')
     ON CONFLICT (lower(email)) DO UPDATE SET role='admin', password_hash=EXCLUDED.password_hash, name=EXCLUDED.name`,
    [email.trim().toLowerCase(), name, hash],
  );
  console.log(`Administrateur prêt : ${email}`);
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});

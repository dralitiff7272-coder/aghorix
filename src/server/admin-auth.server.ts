// Who is using the admin panel, and what they may do.
//
// Sign-in works without a domain: the admin types their email, gets a 6-digit code from the
// shop's Gmail, and receives a 14-day session cookie. Only a hash of each code and session is
// stored. Owners listed in the OWNER_EMAILS secret can always sign in; they add managers and
// packers on the Staff page.
//
// If the site later sits behind Cloudflare Access (on a custom domain), a valid Access token
// also signs the admin in.

import { deleteCookie, getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";

import { getDb, getEnv, isTestMode, testPin } from "./env.server";
import { sendMail } from "./mail.server";

export type Role = "owner" | "manager" | "packer";
export type Perm =
  | "orders" // see orders, print, courier details, notes
  | "orders.manage" // confirm, cancel, refuse, block numbers
  | "catalogue"
  | "customers"
  | "cash"
  | "marketing" // coupons, reviews, back-in-stock
  | "claims"
  | "reports"
  | "content" // site text and settings
  | "staff"
  | "backups"
  | "audit";

const ROLE_PERMS: Record<Role, Perm[]> = {
  owner: [
    "orders",
    "orders.manage",
    "catalogue",
    "customers",
    "cash",
    "marketing",
    "claims",
    "reports",
    "content",
    "staff",
    "backups",
    "audit",
  ],
  manager: [
    "orders",
    "orders.manage",
    "catalogue",
    "customers",
    "cash",
    "marketing",
    "claims",
    "reports",
    "audit",
  ],
  packer: ["orders"],
};
export const permsOf = (role: Role) => ROLE_PERMS[role];

export type Admin = { email: string; role: Role; perms: Perm[] };

export class NotAdminError extends Error {
  constructor(message = "Sign in to the admin panel first.") {
    super(message);
  }
}

const COOKIE = "agx_admin";
const SESSION_DAYS = 14;

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

const ownerEmails = async () =>
  ((await getEnv()).OWNER_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** The role this email has, or null if it may not sign in. */
async function roleOf(email: string): Promise<Role | null> {
  if ((await ownerEmails()).includes(email)) return "owner";
  const db = await getDb();
  const row = await db
    .prepare("SELECT role FROM staff WHERE email = ? AND active = 1")
    .bind(email)
    .first<{ role: Role }>();
  return row?.role ?? null;
}

/* ---------------- One-time code sign-in ---------------- */

/** Sends a sign-in code if the email may sign in. Always answers the same way. */
export async function requestCode(rawEmail: string): Promise<{ ok: true; message: string }> {
  const email = rawEmail.trim().toLowerCase();
  let message = "If that email may sign in, a 6-digit code is on its way. It works for 10 minutes.";
  // ⚠️ Temporary Vercel test mode: the code is the AGX_TEST_PIN setting, and no email is sent.
  const pin = testPin();
  if (isTestMode()) {
    if (!pin)
      return { ok: true, message: "Test mode is on, but no test PIN (AGX_TEST_PIN) is set." };
    message = "Test mode: enter your 6-digit test PIN instead of an emailed code.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: true, message };
  if (!(await roleOf(email))) return { ok: true, message };
  const db = await getDb();
  const last = await db
    .prepare("SELECT created_at FROM login_codes WHERE email = ?")
    .bind(email)
    .first<{ created_at: string }>();
  if (last && Date.now() - new Date(`${last.created_at.replace(" ", "T")}Z`).getTime() < 60_000)
    return { ok: true, message: "A code was just sent. Wait a minute before asking for another." };
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000;
  const code = pin ?? n.toString().padStart(6, "0");
  await db
    .prepare(
      `INSERT INTO login_codes (email, code_hash, expires_at, attempts, created_at)
       VALUES (?, ?, datetime('now', '+10 minutes'), 0, datetime('now'))
       ON CONFLICT (email) DO UPDATE SET code_hash = excluded.code_hash,
         expires_at = excluded.expires_at, attempts = 0, created_at = excluded.created_at`,
    )
    .bind(email, await sha256(`${email}:${code}`))
    .run();
  if (import.meta.env.DEV) console.info(`[admin] sign-in code for ${email}: ${code}`);
  if (pin) return { ok: true, message };
  await sendMail(
    `${code} is your AG HORIX admin code`,
    `Your sign-in code is ${code}\n\nIt works for 10 minutes. If you didn't ask for it, ignore this email.`,
    email,
  );
  return { ok: true, message };
}

/** Checks a code; on success starts a session (cookie) and returns the admin. */
export async function verifyCode(
  rawEmail: string,
  rawCode: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = rawEmail.trim().toLowerCase();
  const code = rawCode.replace(/\D/g, "");
  const db = await getDb();
  const row = await db
    .prepare(
      "SELECT code_hash, attempts, expires_at > datetime('now') AS live FROM login_codes WHERE email = ?",
    )
    .bind(email)
    .first<{ code_hash: string; attempts: number; live: number }>();
  const fail = { ok: false as const, error: "That code is wrong or has expired." };
  if (!row || !row.live || row.attempts >= 5) return fail;
  if (row.code_hash !== (await sha256(`${email}:${code}`))) {
    await db
      .prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?")
      .bind(email)
      .run();
    return fail;
  }
  const role = await roleOf(email);
  if (!role) return fail;
  const token = randomHex(32);
  await db.batch([
    db.prepare("DELETE FROM login_codes WHERE email = ?").bind(email),
    db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')"),
    db
      .prepare(
        `INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'))`,
      )
      .bind(await sha256(token), email),
    db.prepare("UPDATE staff SET last_login = datetime('now') WHERE email = ?").bind(email),
  ]);
  if (import.meta.env.DEV) deleteCookie("agx_dev_signed_out", { path: "/" });
  setCookie(COOKIE, token, {
    httpOnly: true,
    secure: !import.meta.env.DEV,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
  return { ok: true };
}

export async function signOut() {
  const token = getCookie(COOKIE);
  if (token) {
    const db = await getDb();
    await db
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256(token))
      .run();
  }
  deleteCookie(COOKIE, { path: "/" });
  // Under `vite dev` you are signed in automatically; this lets you try the sign-in page.
  if (import.meta.env.DEV) setCookie("agx_dev_signed_out", "1", { path: "/", httpOnly: true });
}

/* ---------------- Cloudflare Access (optional) ---------------- */

type Jwk = JsonWebKey & { kid: string };
let certs: { at: number; keys: Jwk[] } | undefined;

async function accessKeys(team: string): Promise<Jwk[]> {
  if (certs && Date.now() - certs.at < 60 * 60 * 1000) return certs.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access certs: HTTP ${res.status}`);
  const body = (await res.json()) as { keys: Jwk[] };
  certs = { at: Date.now(), keys: body.keys };
  return body.keys;
}

const b64urlBytes = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const b64urlJson = (s: string) => JSON.parse(new TextDecoder().decode(b64urlBytes(s))) as unknown;

/** The signed-in email from a Cloudflare Access token, or null when missing, forged or expired. */
async function accessEmail(): Promise<string | null> {
  const env = await getEnv();
  const team = env.ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const aud = env.ACCESS_AUD;
  if (!team || !aud) return null;
  const token = getRequestHeader("cf-access-jwt-assertion") ?? getCookie("CF_Authorization");
  if (!token) return null;
  try {
    const [h, p, sig] = token.split(".");
    if (!h || !p || !sig) return null;
    const header = b64urlJson(h) as { kid?: string; alg?: string };
    if (header.alg !== "RS256") return null;
    const jwk = (await accessKeys(team)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlBytes(sig),
      new TextEncoder().encode(`${h}.${p}`),
    );
    if (!ok) return null;
    const claims = b64urlJson(p) as {
      aud?: string | string[];
      exp?: number;
      iss?: string;
      email?: string;
    };
    const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!auds.includes(aud)) return null;
    if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
    if (claims.iss !== `https://${team}`) return null;
    return claims.email?.toLowerCase() ?? null;
  } catch {
    return null;
  }
}

/* ---------------- The check every admin request makes ---------------- */

/** The signed-in admin, or null. Under `vite dev` you are the local owner until you sign in
 *  as someone (to try a role) or sign out (to see the sign-in page). */
export async function currentAdmin(): Promise<Admin | null> {
  if (import.meta.env.DEV && !getCookie("agx_dev_signed_out") && !getCookie(COOKIE))
    return { email: "local-dev", role: "owner", perms: permsOf("owner") };
  let email = await accessEmail();
  if (!email) {
    const token = getCookie(COOKIE);
    if (!token) return null;
    const db = await getDb();
    const s = await db
      .prepare("SELECT email FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')")
      .bind(await sha256(token))
      .first<{ email: string }>();
    email = s?.email ?? null;
  }
  if (!email) return null;
  const role = await roleOf(email);
  return role ? { email, role, perms: permsOf(role) } : null;
}

/** The admin, or throws NotAdminError when signed out or not allowed to do `perm`. */
export async function requireAdmin(perm: Perm = "orders"): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) throw new NotAdminError();
  if (!admin.perms.includes(perm)) throw new NotAdminError("Your role can't do that.");
  return admin;
}

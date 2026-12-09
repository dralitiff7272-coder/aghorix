// Stand-in for `cloudflare:sockets` in builds that don't target Cloudflare Workers (Vercel).
// Email needs Workers' TCP sockets; elsewhere there are no Gmail secrets, so this never runs.
export function connect(): never {
  throw new Error("Email can only be sent when the shop runs on Cloudflare Workers.");
}

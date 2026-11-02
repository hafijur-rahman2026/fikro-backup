// Test-only Access stand-in: an RSA key, a JWKS server, and a minter for Access-style JWTs.
import crypto from "node:crypto";
import http from "node:http";
export function makeIssuer({ team = "test-team.cloudflareaccess.com", aud = "test-aud" } = {}) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const kid = "test-kid-1";
  const jwk = { ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };
  const b64u = (b) => Buffer.from(b).toString("base64url");
  function mint(email, opt = {}) {
    const now = Math.floor(Date.now() / 1000);
    const head = b64u(JSON.stringify({ alg: "RS256", kid, typ: "JWT" }));
    // sub: like Access, a stable id per identity (derived from the email); opt.sub overrides it, opt.sub === null leaves it out.
    const sub = opt.sub === null ? undefined : opt.sub || "test-" + crypto.createHash("sha256").update(String(email)).digest("hex").slice(0, 16);
    const pay = b64u(JSON.stringify({ aud: [opt.aud || aud], email, iss: "https://" + (opt.team || team), iat: now, nbf: now, exp: now + (opt.ttl ?? 3600), sub, type: "app" }));
    const key = opt.otherKey ? crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey : privateKey;
    const sig = crypto.sign("RSA-SHA256", Buffer.from(head + "." + pay), key);
    return head + "." + pay + "." + b64u(sig);
  }
  function serve(port) {
    const s = http.createServer((q, r) => { r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify({ keys: [jwk] })); });
    return new Promise((res) => s.listen(port, "127.0.0.1", () => res(s)));
  }
  return { team, aud, mint, serve };
}

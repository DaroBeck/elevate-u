import "server-only";

import { createLocalJWKSet, createRemoteJWKSet, errors, jwtVerify } from "jose";
import keys from "./canopyPreviewKeys.json";
import { canopyPreviewIssuer, canopyPreviewOrigins } from "./canopyPreviewAuthConfig";

const localKeys = createLocalJWKSet(keys);
let remoteKeys: ReturnType<typeof createRemoteJWKSet> | undefined;

/** Use Clerk's public signing keys because the hosted preview cannot verify via its Backend API. */
export async function verifyCanopyPreviewSession(req: Request) {
  const issuer = canopyPreviewIssuer();
  const bearer = req.headers.get("authorization") ?? "";
  if (!issuer || !bearer.startsWith("Bearer ") || bearer.length > 8192) return null;

  const token = bearer.slice(7);
  const options = { issuer, algorithms: ["RS256"], requiredClaims: ["exp", "iat", "nbf", "sub", "sid", "azp"], maxTokenAge:"2 minutes", clockTolerance:5 };
  try {
    const {payload} = await jwtVerify(token, localKeys, options).catch(error => {
      if (!(error instanceof errors.JWKSNoMatchingKey)) throw error;
      remoteKeys ??= createRemoteJWKSet(new URL("/.well-known/jwks.json", issuer), {timeoutDuration:3500});
      return jwtVerify(token, remoteKeys, options);
    });
    if (payload.sts === "pending" || (payload.sts !== undefined && payload.sts !== "active")) return null;
    if (typeof payload.azp !== "string" || !canopyPreviewOrigins().includes(payload.azp)) return null;
    if (req.method === "POST" && req.headers.get("origin") !== payload.azp) return null;
    if (!/^user_[A-Za-z0-9]+$/.test(payload.sub ?? "") ||
        typeof payload.sid !== "string" || !/^sess_[A-Za-z0-9]+$/.test(payload.sid)) return null;
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

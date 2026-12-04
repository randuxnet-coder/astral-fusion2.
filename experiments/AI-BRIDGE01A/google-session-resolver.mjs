// Trusted Google-backed Astral session resolver for server-only API boundaries.
import { resolveGoogleSession } from './google-auth.mjs';

export function resolveAstralGoogleSession(request, env=process.env) {
  return resolveGoogleSession(request, env);
}

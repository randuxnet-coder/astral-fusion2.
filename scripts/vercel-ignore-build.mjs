// Vercel Ignored Build Step: exit 1 builds; exit 0 skips.
// Keep the production release gate exact; allow Preview only on the isolated AI bridge branch.
const env = process.env.VERCEL_ENV ?? "";
const ref = process.env.VERCEL_GIT_COMMIT_REF ?? "";
const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? "";

const approvedRelease =
  (env === "production" || env === "preview") &&
  ref === "release/user01-candidate" &&
  sha === "e9fa325ad0a29cf31dde52435cd7604e762e2354";

const approvedExperimentPreview =
  env === "preview" &&
  ref === "experiments/ai-bridge01e-menu-diagnostics02";

process.exit(approvedRelease || approvedExperimentPreview ? 1 : 0);

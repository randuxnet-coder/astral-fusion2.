// Vercel Ignored Build Step: exit 1 builds; exit 0 skips.
// Keep Production restricted to the two explicitly approved release branches.
// The user02 candidate is the reviewed Preview commit promoted for end-user testing.
const env = process.env.VERCEL_ENV ?? "";
const ref = process.env.VERCEL_GIT_COMMIT_REF ?? "";
const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? "";

const approvedOriginalRelease =
  (env === "production" || env === "preview") &&
  ref === "release/user01-candidate" &&
  sha === "e9fa325ad0a29cf31dde52435cd7604e762e2354";

const approvedUser02Production =
  env === "production" &&
  ref === "release/user02-candidate";

const approvedExperimentPreview =
  env === "preview" &&
  ref === "experiments/ai-bridge01e-menu-diagnostics02";

const approvedF2wPreview =
  env === "preview" &&
  ref === "f2w-integration-test";

process.exit(
  approvedOriginalRelease || approvedUser02Production ||
  approvedExperimentPreview || approvedF2wPreview ? 1 : 0
);

/**
 * Release identifier for the deployed build.
 * Vercel provides VERCEL_GIT_COMMIT_SHA at build time; locally the value falls
 * back to "dev". Nothing secret is exposed: only the short commit is shown.
 */
export function releaseId(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA ?? '';
  return sha ? `celestyria-${sha.slice(0, 7)}` : 'celestyria-dev';
}

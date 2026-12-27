/** @type {import('next').NextConfig} */
const nextConfig = {
  // Stop `next dev` from generating AGENTS.md
  agentRules: false,
};

// Storybook and its tests read this file too, but serve from their own root
const isStorybook = process.env.STORYBOOK || process.env.VITEST;
const isGithubActions = (!isStorybook && process.env.GITHUB_ACTIONS) || false;

let assetPrefix = "";
let basePath = "";

if (isGithubActions) {
  const repo = process.env.GITHUB_REPOSITORY.replace(/.*?\//, "");
  assetPrefix = `/${repo}/`;
  basePath = `/${repo}`;
}

// The copy of Storybook published with the site lives one folder further down
if (process.env.STORYBOOK_SITE) {
  const repo = process.env.GITHUB_ACTIONS
    ? `/${process.env.GITHUB_REPOSITORY.replace(/.*?\//, "")}`
    : "";
  basePath = `${repo}/storybook`;
  assetPrefix = `${basePath}/`;
}

nextConfig.assetPrefix = assetPrefix;
nextConfig.basePath = basePath;
const owner = (process.env.GITHUB_REPOSITORY ?? "").split("/")[0];
nextConfig.env = {
  NEXT_PUBLIC_BASE_PATH: basePath,
  NEXT_PUBLIC_SITE_URL: isGithubActions
    ? `https://${owner}.github.io${basePath}`
    : "http://localhost:3000",
};
// Each language page is a folder, such as /fr/
nextConfig.trailingSlash = true;
nextConfig.output = "export";

export default nextConfig;

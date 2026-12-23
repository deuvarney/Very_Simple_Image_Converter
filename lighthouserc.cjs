// Scores are checked against the built site, served as GitHub Pages serves it
const repo = process.env.GITHUB_ACTIONS
  ? process.env.GITHUB_REPOSITORY.split("/")[1]
  : "";
const root = `http://127.0.0.1:4173/${repo ? `${repo}/` : ""}`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: "node e2e/serve.mjs",
      url: [root, `${root}ar/`],
      numberOfRuns: 3,
      settings: { chromeFlags: "--headless=new --no-sandbox" },
    },
    assert: {
      assertions: {
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        // Timing varies between machines, so this one only warns
        // The exported HTML must already be laid out like the running app
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "categories:performance": ["warn", { minScore: 0.75 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};

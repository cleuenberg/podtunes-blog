// Lighthouse CI against the production build (only published articles).
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node scripts/serve-dist.mjs',
      startServerReadyPattern: 'Serving dist',
      url: [
        'http://localhost:4400/blog/',
        'http://localhost:4400/blog/archive/',
        'http://localhost:4400/blog/category/artists/',
      ],
      numberOfRuns: 1,
      settings: { chromePath: process.env.CHROME_PATH || undefined },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'categories:seo': ['error', { minScore: 1 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
};

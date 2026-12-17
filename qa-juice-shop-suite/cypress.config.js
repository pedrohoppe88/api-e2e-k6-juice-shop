const fs = require('fs');
const path = require('path');
const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    supportFile: 'cypress/support/commands.js',
    setupNodeEvents(on) {
      on('after:run', (results) => {
        if (!results || !Array.isArray(results.runs)) {
          return;
        }

        const resultsDir = path.join(__dirname, 'cypress', 'results');
        fs.mkdirSync(resultsDir, { recursive: true });

        const summary = {
          totalTests: results.totalTests || 0,
          totalPassed: results.totalPassed || 0,
          totalFailed: results.totalFailed || 0,
          totalPending: results.totalPending || 0,
          totalSkipped: results.totalSkipped || 0,
          totalDurationMs: results.totalDuration || 0,
          runs: results.runs.map((run) => ({
            spec: run.spec?.name || 'unknown',
            tests: run.stats?.tests || 0,
            passes: run.stats?.passes || 0,
            failures: run.stats?.failures || 0,
            pending: run.stats?.pending || 0,
            skipped: run.stats?.skipped || 0,
            durationMs: run.stats?.duration || 0,
          })),
        };

        fs.writeFileSync(
          path.join(resultsDir, 'summary.json'),
          JSON.stringify(summary, null, 2),
        );
      });
    },
  },
  viewportWidth: 1280,
  viewportHeight: 720,
  video: false,
  screenshotOnRunFailure: true,
});

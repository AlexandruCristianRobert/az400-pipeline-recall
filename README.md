# Pipeline Recall for AZ-400

[Open the practice app](https://alexandrucristianrobert.github.io/az400-pipeline-recall/)

Independent practice for the build and release pipeline skills in the [AZ-400 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400). All questions are original. The examples use illustrative names, service connections, variables and version tags. They are study excerpts and assume prerequisites such as checkout, authentication and permissions where applicable.

## Study routine

1. Start a ten-question mixed session. Explain your choice before checking the answer. Open the worked YAML after answering.
2. Use **Library** to look up a task, action or parameter. Each reference has an example, input descriptions and a link to the documentation. Bookmark confusing pairs and select the bookmarked filter in **Session settings**.
3. Use **Flashcards** for names, then **YAML drills** to type an input or function from memory. Use the spelling shown in the reference for input names. The trainer also accepts the listed Azure input aliases.
4. Switch to **Exam scenarios** for troubleshooting and design decisions. Retry mistakes from the result screen. Return to **Progress** for spaced review.

The 81 references cover 31 Azure tasks, 20 GitHub actions and 30 platform-specific expression functions. The 387 prompts include 75 selection questions, 75 self-rated cards, 187 input blanks, 24 function blanks and 26 scenarios. Several formats intentionally revisit the same concept.

The Library keeps Azure’s `succeeded()`, `failed()` and `always()` and GitHub’s `success()`, `failure()` and `always()` for lookup. Practice skips these checks, including combinations with other conditions.

Misses are due immediately. Correct recall increases the review interval to 1, 3, 7, 14 and 30 days. Each prompt has a separate history. Practice modes retain their current sessions. Starting a new session or targeted review replaces the session for that mode. Answer history, bookmarks, theme and sessions are local to the current browser and device. Clearing site data removes them. No sign-in or cloud credentials are needed.

Use A through D or 1 through 4 to choose an option, Enter to check and continue, S to bookmark, and Escape to close a dialog.

## Sources

The trainer links directly to the [Azure task reference](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/?view=azure-pipelines), [Azure expressions](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops), individual action repositories, [GitHub expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions) and [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax). Check current versions and compatibility before using any example in production.

## Development

Use Node.js 24 or later, npm and Chrome for browser tests.

```sh
npm ci
npm test
npm run dev
npm run build
npm run test:browser
```

The browser test serves the production files inside an isolated Playwright context. Set TEST_SITE to a deployed URL ending in a slash to run it against that site. Pushes to main run both test suites, then publish dist through GitHub Pages.

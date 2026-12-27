# Daymark Code Audit

*Generated: 2026-12-27 | Scope: static app, build scripts, and project documentation | Confidence: Medium*

## Executive Summary

Daymark is a compact dependency-free static task and notes app with clean separation of markup, styles, and behavior. The JavaScript passes a syntax check and the app is reachable through a local static server. The main correctness risk is browser storage: reads are guarded, but writes are not, and stored arrays are accepted without validating their item shape. This can produce false success after a failed write or runtime failures from malformed local-storage data.

The review also found one visible interaction bug: the "Sort by" control has no event handler, so it looks interactive but does nothing. The repository previously had no automated test suite; Playwright E2E coverage has now been added for core task and note journeys.

## Key Findings

### 1. Storage writes are unguarded

**Severity: High**

`saveState()` calls `localStorage.setItem()` without handling exceptions, while `readStored()` does handle read and JSON parse failures ([app.js lines 21-30](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L21-L30), [app.js lines 57-60](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L57-L60)).

Browsers can throw `SecurityError` when persistence is blocked, and storage writes can fail when quota is exceeded ([MDN: localStorage exceptions](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#exceptions)). The app will not catch that failure. It will continue updating its in-memory state, often show a success toast, and lose the change after reload.

**Recommendation:** Wrap both reads and writes in one storage layer, validate values, and report persistence failure explicitly. Do not report "Task added" or "Note saved" unless persistence succeeds.

### 2. Stored arrays are not schema-validated

**Severity: High**

`readStored()` accepts any JSON array, even arrays containing `null`, missing fields, or values of the wrong type ([app.js lines 21-34](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L21-L34)). Rendering later assumes `task.category` is a string ([app.js lines 82-84](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L82-L84), [app.js lines 96-104](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L96-L104)).

Malformed but valid JSON can therefore crash rendering instead of falling back to starter data.

**Recommendation:** Validate the expected fields and types for each task and note. Normalize legacy or malformed entries and remove them only after the user is warned or the app has a safe migration path.

### 3. The sort control is non-functional

**Severity: Medium**

The interface presents a "Sort by" button ([index.html lines 134-139](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L134-L139)), but the JavaScript never attaches a sort event or sorting implementation. The task list has no sort state or sorting function.

**Recommendation:** Either implement sorting with a visible, accessible menu or remove the control to avoid a dead affordance.

### 4. Several controls are visual only

**Severity: Medium**

The notification, profile, and card-menu controls have button semantics but no visible behavior ([index.html lines 60-64](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L60-L64), [index.html lines 78-81](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L78-L81), [index.html lines 99-103](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L99-L103)). If these controls are intentional placeholders, the UI should not present them as active actions. If they are intended features, they need handlers and defined states.

**Recommendation:** Implement or convert them to non-interactive presentation elements.

### 5. Live-region and dynamic UI behavior needs browser verification

**Severity: Low**

Task and notes containers use `aria-live="polite"` ([index.html lines 145-146](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L145-L146), [index.html lines 171-172](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L171-L172)). Dynamic replacement can still be noisy for assistive technology, and MDN recommends updating a dedicated empty live region for concise announcements ([MDN: aria-live](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live)).

The app already has a dedicated toast status region ([index.html lines 180-181](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html#L180-L181)), so it should avoid announcing both the whole list and the toast for a single mutation.

**Recommendation:** Use live regions selectively and test keyboard, focus, and screen-reader behavior.

## Positive Findings

- Task and note content is escaped before HTML insertion ([app.js lines 62-70](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L62-L70), [app.js lines 96-104](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L96-L104), [app.js lines 134-140](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L134-L140)).
- The app is dependency-free at runtime and deploys the `public` directory, as documented in [README.md lines 1-10](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/README.md#L1-L10) and [vercel.json](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/vercel.json).
- Search and view switching are implemented consistently through shared render functions ([app.js lines 86-93](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L86-L93), [app.js lines 193-199](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L193-L199), [app.js lines 279-294](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js#L279-L294)).
- The build script checks both Node version and Vercel CLI availability before running Vercel ([vercel-build.sh lines 4-25](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/scripts/vercel-build.sh#L4-L25)).

## Verification

- `node --check public/app.js`: passed.
- Local static server: `HTTP/1.0 200 OK` for `/`; `app.js` returned successfully.
- Playwright: 4 E2E tests passed on system Chrome.
- Automated coverage: task add/complete/delete, note add/delete, search, and reload persistence.
- Browser interaction automation: verified in Chromium-based Playwright using system Chrome.

## Priority Action Plan

1. Add a safe storage boundary with exception handling and schema validation.
2. Make mutation success depend on successful persistence.
3. Implement sorting or remove the Sort control.
4. Disable or implement placeholder profile, notification, and card-menu controls.
5. Add focused browser tests for add, complete, delete, search, note editing, and blocked or full storage.

## Sources

1. [Project: public/app.js](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/app.js)
2. [Project: public/index.html](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/public/index.html)
3. [Project: README.md](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/README.md)
4. [Project: vercel.json](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/vercel.json)
5. [Project: scripts/vercel-build.sh](https://github.com/nhatthaiquang-agilityio/analysis-site/blob/main/scripts/vercel-build.sh)
6. [MDN: Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
7. [MDN: aria-live](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live)

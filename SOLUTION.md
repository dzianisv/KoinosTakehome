# Solution

## Backend

**Async I/O**: Replaced `fs.readFileSync` → `fs.promises.readFile`. Non-blocking.

**Stats caching**: In-memory cache in `stats.js`, invalidated on POST. Stale if file modified externally—could add `fs.watch()` but overkill here.

**Tests**: 12 Jest tests covering GET/POST routes, pagination, search, error cases. Tests use real data file (restored after each run).

## Frontend

**Memory leak**: `AbortController` in useEffect cleanup. Cancels in-flight fetches on unmount.

**Pagination + Search**: Server-side via `page`, `limit`, `q` params. 300ms debounce on search input.

**Virtualization**: `react-window` for the item list. Fixed 56px row height.

**UI**: Loading skeletons, ARIA labels, exponential backoff retry (3 attempts max).

## Testing

```bash
npm test              # all
npm run test:backend  # 12 tests
npm run test:frontend # 8 tests
npm run test:e2e      # playwright
```

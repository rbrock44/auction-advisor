import { Blob as NodeBlob } from 'node:buffer';

// jsdom's Blob has no stream(), which building and reading share links needs.
globalThis.Blob = NodeBlob as unknown as typeof Blob;

// Pages save the auction as they go, so start each test with nothing stored.
beforeEach(() => window.localStorage.clear());

// Jasmine reset spies and timers between tests; Vitest needs telling.
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

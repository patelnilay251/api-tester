## 2024-05-24 - [Accessibility and Feedback Patterns]
**Learning:** Icon-only buttons are prevalent in node-based UIs but often lack accessibility labels. Shared state for feedback (like a single `isCopied` boolean) causes simultaneous UI updates for independent actions.
**Action:** Always provide `aria-label` and `title` for icon-only buttons. Use localized state or unique IDs to track action feedback (e.g., `copiedId`) to ensure clarity.

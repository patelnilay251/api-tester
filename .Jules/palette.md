## 2024-05-22 - [Accessibility-First Component Pattern]
**Learning:** Icon-only buttons in node-based UIs are frequently overlooked in basic accessibility sweeps. Adding both `aria-label` and `title` (with shortcut hints) significantly improves UX for both keyboard and mouse users.
**Action:** Always include `aria-label` and `title` for icon-only buttons, and use component-scoped unique IDs for form label associations in future node components.

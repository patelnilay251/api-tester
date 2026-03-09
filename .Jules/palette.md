## 2025-05-14 - Visual Feedback for Copy Actions
**Learning:** In node-based interfaces where multiple copyable elements exist, providing localized visual feedback (icon swapping + "Copied!" text) significantly improves the user's confidence that the action succeeded without needing to check their clipboard. Using a shared state like `copiedId` with a timer is an efficient way to manage this for multiple buttons.
**Action:** Always implement icon-swapping feedback for copy buttons and ensure icon-only buttons have both `aria-label` and `title`.

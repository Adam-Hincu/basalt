/** Temporary generated-notes payload — markdown as the model would return. */
export const GENERATE_NOTES_TEMPLATE = `# Design Review — Basalt Notes
Captured from this morning's recording. **Decisions** are marked in bold.
## Summary
The team aligned on an Apple-style reveal for generated notes. Playback stays on the draft; the overview should materialize only after Generate Notes is pressed.
## What we heard
- Keep the animation native — SwiftUI springs, no per-frame JavaScript
- Prepare the layout first, then play
- Reuse the same reveal for titles, summaries, and any other copy
- Markdown is the source of truth coming back from the model
## Decisions
1. **Reveal is a standalone component.** Any screen can pass it a string.
2. **Drafts stay empty** until someone asks for notes.
3. **Motion stays quiet.** Fade, a slight rise, and a short blur — then it settles.
> If it does not feel like iOS, it is not done.
## Next
Ship the component, keep this generate path temporary, and wire the real model later.`;

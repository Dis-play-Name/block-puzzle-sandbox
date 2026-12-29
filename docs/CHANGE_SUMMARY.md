# Review map

* reference contains ten untouched upstream blobs in the review repository. No source file in that tree changes. upstream.json records the full file inventory. The original application consists of index.html, bin.js, utopia.html, game-i18n.js, messages.js, three PNGs, CREDITS.md, a solver checker under tools and two separately supplied MP3s.
* build.cjs checks blobs, prepares mode URLs, storage prefixes, icons and optional audio. preview.cjs serves only generated files on loopback. src/edition.js is the offline regional adapter. src/entry.js adds the two title choices to the integrated Original route.
* patch.cjs modifies the main HTML. bin-patch.cjs adds practice to the lazy bin module. src/impacts.js plays original sample variations from src/audio. src/core.js checks cut membership. src/model.js validates and transforms bodies, fragment ancestry and boards. src/engine.js binds queues, sessions, undo, settings, placement and bin transitions.
* src/actors.js handles texture ownership, native attachments, custom drawings, preview, cutting and anchoring. src/editor.js implements body editing, grouped faces, limbs and presets. This file is absent in the Unlimited-only profile.
* src/records.js contains local progress, awards, validation and recovery. src/ui.js presents the menu, tools and trophy list. src/style.css scopes the layout. src/ko.js maps the game language to translated expansion text. Other languages retain upstream UI with English expansion fallback.
* tests contains reproducible checks. docs contains the guides and evidence. .github contains feedback templates. No npm runtime dependencies, analytics, authentication service, service worker or advertising.

## Dependencies

Use Node.js 24.14.1 for the verified build scripts and Git for applying patches. Browser code uses the upstream embedded Three.js r128, WebGL, Web Audio, storage, canvas and DOM. Development tests use playwright-core 1.66.1 and installed Chrome. Other engine checks used matching local Playwright browser binaries. No libraries are installed during launch. Review original embedded notices before redistributing. This review did not certify every third-party component.

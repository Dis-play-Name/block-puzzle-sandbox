# Known issues

- Saves belong to the browser, address and mode. Local files and embedded pages can restrict storage. Use the local server for persistent saves and avoid editing the same mode in multiple tabs.
- Hints can fail after repeated cuts. The original solver assumes a limited number of cuts.
- The hand-drawn face moves as a single image. Individual eye and mouth controls require the standard renderer. The renderer depends on the Seoul time zone or a cached region setting. Changing the interface language alone does not switch it.
- Large boards can pause while pieces load. The default limit is 250 characters. At 500, the tray gets crowded and memory use rises.
- Bin practice saves completed campaign rounds only. Puzzles above 200 reuse transformed layouts.
- The two optional Utopia recordings are absent. The Arcade link opens an external site.
- Mobile tests used browser emulation. Physical phones, Safari and every ending have not been tested.

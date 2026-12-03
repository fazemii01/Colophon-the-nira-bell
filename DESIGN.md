# Design Direction: The Bell of Pulau Nira

## Identity & Mood
An interactive 3D sumi-e ink-wash and copperplate etching graphic novel set in the outer Banda archipelago in November 1978. Visual language draws from monochrome brush-ink illustration, hand-etched shading lines, archival cotton paper, and physical sea-swell camera choreography inspired by SBS *The Boat*.

## Antislop Dials
- **ENERGY:** 3 (Bold literary immersion, full-viewport WebGL ink canvas, dramatic scroll pacing)
- **RHYTHM:** 3 (Asymmetric graphic-novel beats: full-bleed cover, staggered ink panels, storm-tilted split columns, underwater abyss pause, interactive sounding stage, quiet dawn colophon)
- **MOTION:** 3 (Scroll-scrubbed 3D camera journey, ocean wave displacement, slanted rain streaks, storm pitch/roll, interactive shockwave ripple; full calm-motion toggle and `prefers-reduced-motion` parity)

## Committed Palette (2 core + 1 deliberate accent)
- **Sumi Charcoal (`#121210`):** Primary night-sea and ink surface; provides 16.2:1 contrast against archival bone paper.
- **Archival Rag Paper (`#EFEAE0`):** Primary typography ink on dark sea scenes and panel ground in quiet daylight/dawn passages.
- **Seal Vermilion (`#B83B28` / `#9C2F1E` fill / `#E8745E` dark-surface accent):** Inspired by traditional artist hanko seals; reserved strictly for active chapter markers, the interactive bell strike, and focus cues.

## Typography
- **Display (`Cormorant Garamond`):** High-contrast literary book serif echoing carved woodblock titles and fine-press editions.
- **Body & Controls (`Newsreader`):** Optical-size reading serif designed for sustained long-form reading without technical or SaaS visual tropes.

## One-Line Decision Reasons (R-31)
- **Color:** Warm archival rag paper and sumi charcoal match ink-on-paper etching while keeping 16:1 text contrast; vermilion marks only active reading position and the bronze bell cue.
- **3D Style:** High-subdivision smooth organic waves and painted sumi-e 3D depth planes shaded with custom GLSL cross-hatching completely avoid low-poly facets while delivering living 3D depth.
- **Layout:** Staggered asymmetric editorial columns mirror comic panel cadence so the eye alternates between illustrated depth space and tight 58ch reading beats.
- **Controls:** Auto-scroll, sound toggle, calm-motion toggle, and chapter scrubber sit in a minimal transparent-free ink bar with 44px touch targets so the reader controls pacing and comfort at any time.

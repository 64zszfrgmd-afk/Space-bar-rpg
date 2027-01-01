# Space Bar RPG: living bars (0.23 test)

Continuation of quest journal 0.22, base `feature/v0.22-quest-log@46290ec`. This is an independent preview, not a production release. The save format and engine version 0.21.3 remain compatible.

- Nine rooms gain subtle original procedural floor grain, panel joints, window frames, metalwork, vents, tableware, counter terminals and door lighting. Props are either decorative wall fittings, above accessible height or on existing surfaces, so navigation/collision geometry is unchanged.
- Residents change activities deterministically using the existing saved world clock: bars rotate service, drink mixing and cleaning; music-oriented visitors move to the beat; quieter ones rest, watch the view or check a terminal. Selected/nearby residents turn smoothly towards the hero. Borks has separate six-arm working motions. Only levitating species float. Ambient animation continues during a dialogue while the game clock is paused; statistics/quests and save schema are untouched.
- Soft floor-contact decals and theme-specific warm/cool lighting provide depth without costly live shadow maps. No new third-party assets or external service requests.
- The residents menu and dialogues identify current activities. Lighting varies between quiet and busy hours. No new rewards or automatic quest progression.

## Verification and release boundaries

The preview deploy script verifies the pinned quest-journal manifest (313 listed files plus the manifest, 314 previously published files total), main commit and branch head before adding the isolated path. The new save prefix is `spacebar-test-living-bars:`; the bootstrap copies the last test save only once if absent, never changes the older namespaces or production save. Existing Pages root and previews remain byte-identical. Any changed baseline or existing new preview aborts publication rather than replacing it.

Run `npm test` and the two browser suites in `.github/workflows/living-bars-preview.yml`; they cover quest journal regression, nine locations, activity metadata, approach and dialogue, reload and compact phone screen. Physical iPhone and subjective visual quality are not equivalent to automation results; report separately. Do not merge prior PRs or publish the production root without the owner's explicit approval. Update production preservation baseline before a future production release.

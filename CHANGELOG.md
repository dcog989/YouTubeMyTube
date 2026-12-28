# Changelog

Version history of notable project changes, using [conventional commits](https://www.conventionalcommits.org/):

- - -
## v0.25.0 - 2026-12-28
#### Features
- (**comments**) add pre-submit comment audit warning - (7b04aca) - dcog989
- (**content**) add watch anyway action to blocked video overlay - (5027cfb) - dcog989
- (**options**) timestamp the exported backup filename - (7e39184) - dcog989
- add just run recipe to launch the built extension in Firefox - (fc4153b) - dcog989
#### Miscellaneous Chores
- updates, bun 1.5 - (9671079) - dcog989

- - -

## v0.24.2 - 2026-12-26
#### Bug Fixes
- (**content**) hide members-only videos under paid videos - (0ddbd4d) - dcog989
#### Continuous Integration
- (**deps**) bump taiki-e/install-action - (26ee882) - dependabot[bot]
#### Miscellaneous Chores
- updates - (1ee11da) - dcog989

- - -

## v0.24.1 - 2026-12-20
#### Bug Fixes
- (**menu**) keep card visible while channel lookup refreshes menu - (2c88210) - dcog989
- (**patterns**) match keyword filters on whole words only - (895eaf2) - dcog989
#### Miscellaneous Chores
- updates - (aa94321) - dcog989

- - -

## v0.24.0 - 2026-12-19
#### Features
- (**areas**) add option to hide live stream cards - (3a99b92) - dcog989
- (**content**) show matched filter in block details - (d0b5e74) - dcog989
#### Bug Fixes
- (**content**) open settings via service worker from overlays - (d78f6f3) - dcog989
#### Continuous Integration
- (**deps**) bump taiki-e/install-action - (f4c6f4d) - dependabot[bot]
#### Refactoring
- (**ui**) share base tokens and controls - (2a4b34a) - dcog989
#### Miscellaneous Chores
- updates, TS 7.1 - (76ce4d0) - dcog989

- - -

## v0.23.5 - 2026-12-17
#### Bug Fixes
- (**content**) stop covering allowed videos while identity is pending - (a5285e3) - dcog989

- - -

## v0.23.4 - 2026-12-17
#### Bug Fixes
- (**backup**) snapshot pre-write state for in-place mutations - (5d5301f) - dcog989
- (**blocked**) wire controls before storage and allow scrolling - (004363d) - dcog989
- (**build**) refresh watched locale assets in dev - (be9cb2a) - dcog989
- (**content**) stop blanking Shorts while identity resolves - (e26e4d5) - dcog989
- (**content**) keep blocked pages accurately covered during navigation - (30b68ef) - dcog989
- (**content**) retry unresolved Shorts channel lookups - (2c0d9fd) - dcog989
- (**content**) correct card and page entity extraction - (73214b6) - dcog989
- (**content**) pause the pending blank cover - (1367419) - dcog989
- (**content**) stop hiding fundraiser videos in paid filter - (7197749) - dcog989
- (**dnr**) block nocookie embeds and harden rule sync - (398f917) - dcog989
- (**filters**) scan keywords fully and reject overlapping regex alternatives - (0fc8cf5) - dcog989
- (**i18n**) sync non-English placeholders and help copy - (6dcaa7b) - dcog989
- (**import**) harden channel labels and BlockTube parsing - (de8abf3) - dcog989
- (**menu**) repair shadow menus, owner resolution and lookups - (50c0342) - dcog989
- (**normalize**) merge duplicate rows without losing metadata - (147c292) - dcog989
- (**options**) cap and rerun metadata backfill runs - (73d8326) - dcog989
- (**options**) harden imports and backfill restored backups - (fa9a5d6) - dcog989
- (**options**) make the text tester respect the blocking toggle - (96cd894) - dcog989
- (**options**) label pattern controls and clarify confirmations - (77507ad) - dcog989
- (**options**) reconcile entity table edits after blur - (6004dd2) - dcog989
- (**options**) keep channel and video lookups safe - (e2d6eea) - dcog989
- (**options**) harden draft save, conflict and onboarding state - (f63a766) - dcog989
- (**popup**) render and wire controls before async replies - (72f717b) - dcog989
- (**resolve**) reject title-only channel pages and retry partial metadata - (1bf8a5e) - dcog989
- (**rules**) fold merge collisions and clear lookupFailed when complete - (fda7a73) - dcog989
#### Documentation
- correct BlockTube mix option limitation - (13fc24e) - dcog989
#### Tests
- (**content**) cover page evaluation and overlay flows - (4d632cc) - dcog989
#### Continuous Integration
- (**deps**) bump taiki-e/install-action - (c538621) - dependabot[bot]
#### Miscellaneous Chores
- updates - (e55a03b) - dcog989

- - -

## v0.23.3 - 2026-12-08
#### Bug Fixes
- (**content**) hide paid movie search cards - (906a59a) - dcog989
- (**menu**) re-inject when the shared popup reopens without a re-render - (86b1919) - dcog989
#### Miscellaneous Chores
- exclude .copier-answers.yml from yamlfmt - (8cbf9e0) - dcog989
- updates - (d3b2da3) - dcog989

- - -

## v0.23.2 - 2026-12-05
#### Bug Fixes
- (**content**) keep the mix-card rule valid - (3292caf) - dcog989
- (**taplo**) match excludes in nested directories - (9dd4cba) - dcog989
#### Continuous Integration
- (**deps**) bump the actions group with 2 updates - (e0036c7) - dependabot[bot]
#### Miscellaneous Chores
- (**i18n**) refine UI labels, descriptions - (725fcd9) - dcog989
- updates - (ec5b87b) - dcog989

- - -

## v0.23.1 - 2026-12-04
#### Bug Fixes
- stop treating every radio-seeded video as a mix - (349d9d1) - dcog989
#### Continuous Integration
- (**release**) disable Go module caching in the release job - (872193b) - dcog989
#### Miscellaneous Chores
- sync formatter setup from scaffold - (2aedb26) - dcog989
- sync .gitignore from scaffold - (dee5074) - dcog989

- - -

## v0.23.0 - 2026-12-03
#### Features
- (**options**) drop the tester panel subtitle - (694faad) - dcog989
- (**options**) add a tooltip to the header blocking switch - (ad3b0b2) - dcog989
- (**options**) add restore and reset tooltips - (025ca84) - dcog989
- (**options**) title the import/export fieldset - (c365e5e) - dcog989
- (**options**) make URL and Text tester fieldset titles - (38ca89d) - dcog989
- (**options**) title the block pages fieldset - (0e277eb) - dcog989
- (**options**) drop the block pages panel subtitle - (b5fd0c7) - dcog989
- (**options**) tighten import/export copy and space the data panel notes - (e2e4cc5) - dcog989
#### Bug Fixes
- (**background**) serialise startup recovery and install seeding with writes - (52a8d76) - dcog989
- (**blocked**) announce a failed removal - (b0ea491) - dcog989
- (**blocked**) hide the inert remove button and define the hover colour - (c3f3f5b) - dcog989
- (**blocktube**) keep imported filters faithful and localize the skip report - (51ab8be) - dcog989
- (**blocktube**) de-dupe keyword filters case-insensitively on import - (81796c5) - dcog989
- (**content**) align the injected menu row in RTL - (b76a193) - dcog989
- (**content**) make the cover reachable and split the overlay surfaces - (9f2c700) - dcog989
- (**content**) re-evaluate channel headers and test the page decision - (7b4da55) - dcog989
- (**content**) resolve the page channel from its own owner block - (d0a57f0) - dcog989
- (**content**) keep card channel names and recheck Shorts cards - (e21be0d) - dcog989
- (**content**) cover the carousel element in the Shorts selectors - (d3c0d2e) - dcog989
- (**content**) keep the player covered before the first decision - (33927d0) - dcog989
- (**content**) apply menu state changes through applyState - (b6dcd0c) - dcog989
- (**dnr**) block privacy-enhanced embeds and bound retry teardowns - (7fe2869) - dcog989
- (**manifest**) require Chrome 123 for light-dark() - (fc826d2) - dcog989
- (**match**) align comment and direct-navigation matching - (85e0923) - dcog989
- (**menu**) let the storage echo apply menu writes - (cbe49a7) - dcog989
- (**menu**) act on the entity behind the open menu - (1a6d3af) - dcog989
- (**normalize**) dedupe keyword filters the same way imports do - (9a68708) - dcog989
- (**options**) reject imports the page cannot render - (d66c134) - dcog989
- (**options**) skip backfill fixes while a save is in flight - (dbf0c6f) - dcog989
- (**options**) align the tester with the page decision - (588f7f0) - dcog989
- (**options**) align rule editor text for RTL - (78e7795) - dcog989
- (**options**) correct the legacy channel add feedback - (6d39eb1) - dcog989
- (**options**) label the rule editor controls - (1b9fb64) - dcog989
- (**options**) validate row id edits - (a2e130b) - dcog989
- (**options**) announce the active panel to assistive tech - (e411fe6) - dcog989
- (**options**) keep the shell's notices in sync with the draft - (13c300f) - dcog989
- (**options**) confirm an absent state read before loading the draft - (bc08b7f) - dcog989
- (**options**) alphabetise the block pages and sections list - (0739170) - dcog989
- (**patterns**) allow exact repetition inside a repeated group - (0cb42d6) - dcog989
- (**popup**) complete channel blocks and ignore repeat clicks - (e1c478f) - dcog989
- (**resolve**) treat a permanent oEmbed miss as final - (3a03002) - dcog989
- clear the remaining audit findings - (6b05c1c) - dcog989
#### Performance Improvements
- (**content**) skip rescans for metadata-only rule changes - (e33a5dc) - dcog989
#### Documentation
- (**agents**) document applyChannelMeta and the youtu.be popup limit - (6d3342a) - dcog989
- point at a regex the guard still accepts - (59b11c1) - dcog989
#### Tests
- (**background**) cover worker recovery, write order and rejected rules - (19bba7c) - dcog989
- (**blocktube**) correct the parsed title list in the dedupe case - (8026050) - dcog989
- (**menu**) cover the channel-cache failure backoff - (02b242c) - dcog989
- (**options**) cover the save and discard decisions - (aac8642) - dcog989
- (**resolve**) cover the oEmbed handle to channel id fallback - (b75ab16) - dcog989
- (**state**) cover applyChannelMeta - (878b25d) - dcog989
#### Continuous Integration
- (**release**) require the tag to match package.json - (c22dc92) - dcog989
- (**release**) use the committed changelog for release notes - (8280315) - dcog989
#### Refactoring
- (**menu**) fold the icon helper into the injector - (8e0edd3) - dcog989
- (**options**) share the entity panel wiring - (f2d27af) - dcog989
- (**shared**) remove the unused sync request path - (fbff14d) - dcog989
- (**shared**) share the record guard and delay helper - (02bfb73) - dcog989
#### Miscellaneous Chores
- (**cog**) add the cog.toml header - (27af339) - dcog989
- (**cog**) adopt the minimal cog.toml format - (dc7b3cf) - dcog989
- (**content**) remove unused [hidden] button handling - (5f23c6e) - dcog989
- updates, biome - (c45c8ba) - dcog989
- updates - (d2f3253) - dcog989

- - -

## v0.22.0 - 2026-12-02
#### Features
- (**mixes**) block auto-generated mix playlists - (7e940f9) - dcog989
#### CI
- (**deps**) bump actions/setup-go from 7.0.0 to 7.1.0 - (afbed8a) - dependabot[bot]
- disable setup-go module cache - (b99425a) - dcog989
- remove cargo+bun from dependabot - (386afd5) - dcog989
- finish the scaffold workflow and hook alignment - (560aa4a) - dcog989

- - -

## v0.21.0 - 2026-11-28
#### Bug Fixes
- (**content**) filter end-screen recommendations from blocked channels - (16dd024) - dcog989
#### CI
- (**deps**) bump actions/download-artifact from 7 to 8 - (bca88dc) - dependabot[bot]
#### Chores
- (**ci**) align workflows, justfile and release config with scaffold - (ff41ff5) - dcog989

- - -

## 0.20.0 - 2026-11-27
#### Features
- (**options**) add source link and version to the sidebar - (bc66a49) - dcog989
#### Bug Fixes
- (**content**) block shorts in YouTube's carousel layout - (4e16410) - dcog989
#### Miscellaneous Chores
- (**lint**) disable descending-specificity rule for intentional CSS order - (46fd2fa) - dcog989
- updates - (46f5a9b) - dcog989
- sync with scaffold - (e1b1ec2) - dcog989

- - -

## 0.19.1 - 2026-11-22
#### Bug Fixes
- (**content**) hide the Shorts shelf in search results - (085c535) - dcog989
- (**menu**) refresh the shared popup for each menu trigger - (2a9ba6a) - dcog989

- - -

## 0.19.0 - 2026-11-21
#### Features
- (**areas**) add paid videos toggle and hide YouTube Featured shelves - (05b5e3c) - dcog989
- (**content**) block video pages in-page with a blurred player cover - (617cc00) - dcog989
- (**dnr**) block blocked videos embedded in other sites - (281850c) - dcog989
- (**options**) rename the areas panel to pages and sections - (de932be) - dcog989
- (**options**) list videos allowed from the player - (103eeb8) - dcog989
- (**options**) replace window.confirm with an in-page confirmation dialog - (6731cf0) - dcog989
- (**options**) warn when the extension has no access to YouTube - (dce5b25) - dcog989
- (**options**) shorten the import and export buttons and add tooltips - (db375ab) - dcog989
- (**options**) filter the channel and video block lists - (c40b6a6) - dcog989
- (**popup**) report total filter count only - (e129b18) - dcog989
- keep an automatic pre-write snapshot of the block rules - (73f53d8) - dcog989
- apply blocking on YouTube Music - (81aeffa) - dcog989
#### Bug Fixes
- (**backup**) allow the first save and seed the automatic snapshot - (a026e03) - dcog989
- (**blocked**) allow the video the user unblocked - (4b82bef) - dcog989
- (**blocked**) stay on the page when the removal failed - (9bd7a22) - dcog989
- (**build**) keep ZIP timestamps in UTC so an epoch reproduces the same bytes in every timezone - (07a4fc0) - dcog989
- (**build**) ship the license and build from a source archive - (b4e22dd) - dcog989
- (**build**) move web-ext lint out of check and call just from hooks - (4a87102) - dcog989
- (**content**) match channel pages by either identity form - (f50866f) - dcog989
- (**content**) keep the block overlay accurate and modal - (b432519) - dcog989
- (**content**) re-evaluate blocking after in-app navigation - (15a046d) - dcog989
- (**content**) clear the block overlay from the state the removal returned - (7101e31) - dcog989
- (**content**) only answer context requests from this extension - (eeb19f1) - dcog989
- (**content**) time out and cap channel lookups - (69ebe75) - dcog989
- (**content**) make the block overlay fail closed and reachable - (a6f0a1b) - dcog989
- (**content**) filter current comments and missed card types - (16364cb) - dcog989
- (**content**) render the blank cover as soon as the body exists - (cde3f45) - dcog989
- (**content**) re-evaluate state changes the rescan check ignored - (d032a1c) - dcog989
- (**dnr**) harden rule generation and worker reconciliation - (b07c58f) - dcog989
- (**i18n**) localize the options tab title and set the text direction - (d5de80d) - dcog989
- (**icons**) match YouTube favicon geometry and #ff0033 badge red - (0b8aa91) - dcog989
- (**import**) keep BlockTube channel-name semantics and validate ids - (82b121e) - dcog989
- (**menu**) size the injected row from the menu label, not the row box - (9821520) - dcog989
- (**menu**) act on the clicked entity, not a stale one - (611ed62) - dcog989
- (**options**) guard settings import against oversized files and unsaved edits - (d322805) - dcog989
- (**options**) test URLs with the same parsing the Add boxes use - (dc71ec3) - dcog989
- (**options**) cap metadata backfill so a big import cannot hammer YouTube - (55f45a8) - dcog989
- (**options**) restore the blocking switch focus ring - (b8b8a3c) - dcog989
- (**options**) localize the shell controls and expose their state - (b8159e0) - dcog989
- (**options**) keep entity edits authoritative during lookups - (d56da1a) - dcog989
- (**options**) reject imports without a rules list - (41fbaa9) - dcog989
- (**options**) announce status changes and the active panel - (6f46b6e) - dcog989
- (**options**) protect drafts across save, discard and external changes - (5af51c9) - dcog989
- (**popup**) count enabled areas in the total - (390a9fc) - dcog989
- (**popup**) keep the video title, unblock and report failed saves - (96cc3d1) - dcog989
- (**resolve**) retry empty lookups and never guess between same-name channels - (89f6bb0) - dcog989
- (**resolve**) follow the id-handle-name fallback for channel lookups - (f61b8be) - dcog989
- (**shared**) make channel matching identity-aware and merges linear - (57273e3) - dcog989
- (**ui**) consistent accent coloring - (42f3b90) - dcog989
- (**url**) reject channel paths that are not channel ids - (6a69d83) - dcog989
- (**url**) validate entity ids and accept scheme-less links - (359ad11) - dcog989
- harden state loading, normalization and mutation validation - (232db8a) - dcog989
#### Performance Improvements
- (**content**) skip the card rescan when only areas change - (43f9c15) - dcog989
- (**content**) cap concurrent channel lookups - (00c5d3e) - dcog989
- (**content**) run in the top frame only and dedupe mutation records - (872d473) - dcog989
- (**rules**) normalize channel lookups once per scan - (c5a11de) - dcog989
#### Documentation
- (**agents**) add the content, popup and blocked modules to the file map - (f890520) - dcog989
- agents.md refined - (54d0f35) - dcog989
- disclose music.youtube.com and list the missing key files - (6e9f4f6) - dcog989
- agents.md refined - (8b48c73) - dcog989
- readme refined - (327518b) - dcog989
#### Tests
- (**content**) guard state rescans, batching, playback leases and lookup limits - (ec538b8) - dcog989
- (**menu**) cover the block/unblock decision - (ba38f37) - dcog989
- cover the ZIP writer and check markup keys against the catalog - (dd97b08) - dcog989
- include data operations in the coverage gate - (5fa340d) - dcog989
#### Continuous Integration
- (**release**) allow re-running a release for an existing tag - (60d56e0) - dcog989
- pin the toolchain and isolate the release token - (62998a3) - dcog989
- install just in the release job - (f433854) - dcog989
#### Refactoring
- (**content**) drop the allowed-video exception list in favor of a settings hint - (c78c386) - dcog989
- (**content**) type the block surface rule and guard its tables - (46fa2f7) - dcog989
- (**dnr**) derive rule counts from the plan - (e98b7b0) - dcog989
- (**options**) fold the sorter into the table sorter - (2d4dae8) - dcog989
- (**options**) share entity tables and keep edits in place - (4517fd2) - dcog989
- (**scripts**) use node:zlib crc32 instead of a hand-rolled table - (990d397) - dcog989
#### Miscellaneous Chores
- (**build**) call just from the git hooks - (987a073) - dcog989
- (**build**) call just from the git hooks - (9c64ee6) - dcog989
- (**build**) call the just recipes from CI, hooks and docs - (92b87d2) - dcog989
- (**build**) wrap the remaining dev scripts in just - (dd2f063) - dcog989
- (**build**) add an update recipe - (077ca74) - dcog989
- (**build**) add a justfile for the common dev tasks - (b700736) - dcog989
- (**i18n**) drop the unused short theme labels from all catalogs - (636c730) - dcog989
- updates - (f1544f0) - dcog989
- updates - (4d3f86f) - dcog989

- - -

## 0.18.2 - 2026-11-15
#### Bug Fixes
- (**background**) never seed default state on update - (e0d444e) - dcog989
- (**blocktube**) resolve imported labels that carry a handle - (32f4d49) - dcog989

- - -

## 0.18.1 - 2026-11-15
#### Bug Fixes
- (**blocktube**) import channel names as exact-name entries - (96f34d0) - dcog989
- (**dnr**) cap the total number of dynamic rules - (c164007) - dcog989
- (**menu**) let CSS own the injected item highlight - (ca0c396) - dcog989
- (**reason**) label area blocks with the area title - (86860e3) - dcog989
- (**runtime**) treat a failed mutation send as a rejected mutation - (41de420) - dcog989
#### Performance Improvements
- (**content**) cut the per-card DOM walks and redundant rescans - (07e5e45) - dcog989
#### Documentation
- readme refined - (621644f) - dcog989
- agents.md refined - (c0650a6) - dcog989
#### Miscellaneous Chores
- package updates - (771994c) - dcog989

- - -

## 0.18.0 - 2026-10-27
#### Features
- (**options**) resolve legacy /c/ and /user/ channel URLs - (a5f5eb7) - dcog989
- add Chrome compatibility - (da34914) - dcog989
#### Bug Fixes
- (**build**) watch each locale directory in watch mode - (fb7ec73) - dcog989
- (**content**) stop Shorts block surfaces from stalling pager scroll - (1c6283c) - dcog989
- (**content**) hide the m.youtube.com home feed - (2654d86) - dcog989
- (**css**) order .ytb-blank-cover-passive actions rule after .ytb-block-actions - (340525c) - dcog989
- (**dnr**) strip urlFilter syntax characters from entity filters - (4da766e) - dcog989
- (**options**) merge backfill channels with the shared resolver - (1cd79df) - dcog989
- (**options**) apply backfilled metadata through the worker instead of replacing state - (fd06639) - dcog989
- (**popup**) hide the page-context block when it does not apply - (c61431f) - dcog989
- (**resolve**) treat only 404 as missing metadata - (f338d2c) - dcog989
- return an absent storage key without retrying - (1fbb36e) - dcog989
#### Documentation
- (**privacy**) fix the mobile YouTube host in the policy - (d49a882) - dcog989
- (**readme**) stop claiming capped regex cannot be a performance footgun - (e47169b) - dcog989
#### Tests
- (**options**) cover backfill failure and single-write paths - (283f12a) - dcog989
#### Refactoring
- (**content**) drop menu CSS that inline styles always override - (738767d) - dcog989
- (**content**) share one channel cache between filter and menu - (0120dc4) - dcog989
- (**options**) persist backfill fixes once instead of every 25 lookups - (55dc871) - dcog989
#### Miscellaneous Chores
- updates + agents.md refined - (eb278c7) - dcog989

- - -

## 0.17.1 - 2026-10-21
#### Bug Fixes
- (**content**) hide blocked channels' shorts in feed shelves - (c71ca76) - dcog989
#### Miscellaneous Chores
- restore cog's changelog separators after Biome markdown rewrite - (a4b0ec3) - dcog989
- updates - (032eaf2) - dcog989
- add logo to root - (9b0cda3) - dcog989

- - -

## 0.17.0 - 2026-10-18
#### Features
- (**menu**) inject block items into the mobile menu - (7407dc8) - dcog989
#### Bug Fixes
- (**content**) block channels and titles on the current Shorts layout - (a9b2370) - dcog989
- (**content**) block channels on the current Shorts layout - (eb45940) - dcog989
- (**content**) hide mobile playlist cards whose channel is blocked - (eb9a617) - dcog989
#### Documentation
- agents.md refined - (578ae7e) - dcog989
#### Miscellaneous Chores
- (**scripts**) replace tsc with bun check for typechecking - (21eae48) - dcog989
- updates - (494a47c) - dcog989

- - -

## 0.16.4 - 2026-10-06
#### Bug Fixes
- (**content,shared**) recover filters when the startup storage read is empty - (2275d01) - dcog989
#### Miscellaneous Chores
- (**scripts**) fold tests into check and rename check:fix to fix - (d15c53f) - dcog989
- build on cog bump - (1c2c2ba) - dcog989

- - -

## 0.16.3 - 2026-10-06
#### Bug Fixes
- (**content,shared**) recover filters after transient empty storage reads - (9a21fa2) - dcog989
#### Miscellaneous Chores
- updates - (95c0018) - dcog989

- - -

## 0.16.2 - 2026-10-03
#### Bug Fixes
- (**ci**) pin cocogitto-action to v4.2.0 so cog 7 parses cog.toml - (77db87a) - dcog989

- - -

## 0.16.1 - 2026-10-03
#### Bug Fixes
- (**match**) hide comments authored by blocked channels - (ec540bd) - dcog989
- (**match**) hide name-only cards for channels blocked with a resolved id - (7f7cfa4) - dcog989
- (**popup**) let a channel name alone enable and drive the channel block - (155d155) - dcog989
- (**rules**) fall back to channel name when the lookup is name-only - (72b6fc6) - dcog989
- (**unblock**) offer remove for channels matched by display name - (9fe381b) - dcog989
#### Continuous Integration
- (**release**) build release body from cog changelog - (72f7d7b) - dcog989

- - -

## 0.16.0 - 2026-10-03
#### Features
- (**options**) add a discard changes button beside save - (bef907f) - dcog989
- (**options**) pulse the save button when changes activate it - (c28c077) - dcog989
#### Bug Fixes
- (**content**) catch late hydration, page titles and recycled-card changes - (bf475b6) - dcog989
- (**content**) pick menu owner from active trigger and last target - (54fabb8) - dcog989
- (**content**) back off repeated failed channel lookups in menu - (2c44566) - dcog989
- (**content**) remove ytb-blank-player class in blank cover clear - (d700910) - dcog989
- (**content,shared**) scope shorts context, upgrade name-only channels, recover DNR sync, keep filter comments - (380559c) - dcog989
- (**options**) keep changes dirty and report when save fails - (9ac02aa) - dcog989
- (**options**) stage reset as draft instead of committing defaults - (024061e) - dcog989
- (**options**) keep onboarding dismissed when importing a backup - (358a690) - dcog989
#### Performance Improvements
- (**content**) fast-path channel hrefs and dedupe nested card entities - (16374fc) - dcog989
- (**dnr**) use urlFilter for channel id and handle rules to spare the regex cap - (4c322e6) - dcog989
- (**match**) slice pattern input once before testing - (84eb685) - dcog989
- (**menu**) skip owner lookup when no menu containers batched - (2cf7a0d) - dcog989
- (**options**) debounce pattern warning and DNR count recomputation - (061e71d) - dcog989
- (**overlay**) resolve player box light-DOM-first before shadow walks - (a0ddc0c) - dcog989
#### Documentation
- readme more refined - (6e8fcef) - dcog989
- readme refined - (c6ada1a) - dcog989
- correct and condense readme - (2380f3a) - dcog989
- add amo links to readme - (a392fb6) - dcog989
#### Continuous Integration
- (**release**) remove disabled AMO signing step - (8cfe529) - dcog989
#### Miscellaneous Chores
- remove release script - (715fefb) - dcog989
- update screenshots - (8fbeaea) - dcog989
#### Style
- (**options**) reorder onboarding help/btn overrides after base rules - (371b08a) - dcog989

- - -

## 0.15.1 - 2026-10-02
#### Bug Fixes
- (**normalize**) normalize channel handles on state load - (e34d84e) - dcog989

- - -

## 0.15.0 - 2026-10-02
#### Features
- (**options**) add one-time first-run onboarding callout - (1fb380b) - dcog989
- (**options**) warn before closing with unsaved changes - (b9db66e) - dcog989
- (**options**) warn when invalid regex patterns are ignored - (1d7d6cf) - dcog989
- (**options**) replace channel/video help text with instructional placeholders - (dc0f4e6) - dcog989
#### Bug Fixes
- (**backfill**) resolve id-less channel entries via shared completion - (22dae36) - dcog989
- (**background**) compare full DNR rules keyed by id - (149dd44) - dcog989
- (**content**) bound channel cache and skip lookups for known handles - (0fa94e2) - dcog989
- (**dnr**) percent-encode handles in redirect patterns - (4800cc6) - dcog989
- (**menu**) prefer the expanded trigger as the menu owner - (19f02ce) - dcog989
- (**menu**) resolve channel id for cards that expose a handle - (6288039) - dcog989
- (**options**) seed savedSnapshot when loading the initial state - (d707995) - dcog989
- (**options**) keep async lookups on the live draft - (31ae164) - dcog989
- (**options**) remove entity rows by identity, not fuzzy lookup - (7c3679e) - dcog989
- (**resolve**) retry transient lookups and unescape search names - (0db30ae) - dcog989
- (**resolve**) only trust channel search hits whose name matches - (c01d98f) - dcog989
- (**rules**) stop treating channel display names as identifiers - (77711f7) - dcog989
- (**state**) route mutations through the service worker as single writer - (e135d0d) - dcog989
- (**state**) abort writes and DNR sync on a missing storage key - (988d089) - dcog989
- (**url**) accept youtu.be short links in parseYouTubeUrl - (a4bf082) - dcog989
#### Performance Improvements
- (**content**) drop duplicate root handling in processSubtree - (7e3c43c) - dcog989
- (**content**) attach menu shadow observers only on trigger presses - (065f3f5) - dcog989
- (**content**) stop card anchor scan once channel identity is known - (7430449) - dcog989
- (**content**) resolve card title with a single shadow walk - (4cbe740) - dcog989
#### Documentation
- add screenshot to readme - (0bb1afb) - dcog989
#### Refactoring
- (**content**) lazily resolve card channel name fallback - (6408f67) - dcog989
- (**dnr**) derive build and count from one rule plan - (ea97ffb) - dcog989
- (**normalize**) extract isRecord/pickString/pickBoolean helpers - (4fa6f2b) - dcog989
- (**options**) extract pure applyResolvedMeta from addChannel - (ee5214b) - dcog989
- (**popup**) route enabled toggle through rules-service setEnabled - (3faac70) - dcog989
- (**shared**) unify rule counting in summarizeRules - (ddc491e) - dcog989
- relocate activePanel to dom and consolidate popup context state - (bb5dd21) - dcog989
- simplify content plumbing, batching and i18n typing - (a49ada3) - dcog989
- remove dead branches in evaluate, match and popup - (9503787) - dcog989

- - -

## 0.14.4 - 2026-10-02
#### Bug Fixes
- (**options**) fall back to name search for bare channel tokens - (591b333) - dcog989
- (**options**) stop backfill loop on unresolvable entries - (4f0f1e5) - dcog989
- (**popup**) refresh local state after toggling enabled - (df6b8ae) - dcog989
- (**rules**) remove the strongest channel match by id, handle, then name - (f16c624) - dcog989
- (**rules**) normalize handles when compiling rules - (58835aa) - dcog989
- (**theme**) default palette follows the OS to avoid a light flash - (d99ce02) - dcog989
#### Performance Improvements
- (**content**) fast-path menu label lookup before full subtree scan - (ef4d7d4) - dcog989
- (**match**) normalize entity handles once per match - (82e227d) - dcog989
- (**options**) count DNR rules without building them on each keystroke - (fe69d9d) - dcog989
#### Refactoring
- (**blocktube**) merge pattern lists by iterating filter keys - (114512e) - dcog989
- (**content**) split menu injector into owner and inject modules - (0d0fba1) - dcog989
- (**content**) pass the store into applyAreas - (1394830) - dcog989
- <span style="background-color: #d73a49; color: white; padding: 2px 6px; border-radius: 3px; font-weight: bold; font-size: 0.85em;">BREAKING</span>(**firefox**) drop Chrome target and migrate to browser.* API - (5dc17fd) - dcog989
- (**options**) share a generic entity table sorter - (e0239e8) - dcog989
- (**scripts**) share the CRC32 helper between zip writers - (d10e28e) - dcog989
#### Miscellaneous Chores
- (**options**) un-export internal adoptState helper - (9337dce) - dcog989
- (**runtime**) remove unused onInstalled wrapper - (5aef06e) - dcog989
- updates - (93721fb) - dcog989

- - -

## 0.14.3 - 2026-10-02
#### Bug Fixes
- (**content**) extract card titles from the current YouTube DOM - (175d5f9) - dcog989
- (**storage**) avoid clobbering state on transient Firefox storage reads - (700e3f5) - dcog989
#### Miscellaneous Chores
- tidy readme - (7e02f0f) - dcog989
#### Style
- (**options**) order textarea rules to satisfy specificity lint - (c6315d4) - dcog989

- - -

## 0.14.2 - 2026-09-22
#### Miscellaneous Chores
- (**version**) 0.14.1 - (950c3aa) - dcog989

- - -

## 0.14.1 - 2026-09-22
#### Documentation
- add privacy policy + screenshot - (fc74cab) - dcog989

- - -

## 0.14.0 - 2026-09-22
#### Features
- (**options**) collapse empty fuzzy filter fieldsets - (b380d1e) - dcog989

- - -

## 0.13.0 - 2026-09-22
#### Features
- (**options**) resolve channel names to id and handle - (591685b) - dcog989

- - -

## 0.12.0 - 2026-09-22
#### Features
- (**options**) accept channel names in the block-channel field - (c904264) - dcog989

- - -

## 0.11.0 - 2026-09-22
#### Features
- (**options**) label unresolved channels and videos as "Not found" - (a861024) - dcog989
#### Bug Fixes
- (**options**) reject unresolved channel handles - (23ff4ea) - dcog989

- - -

## 0.10.0 - 2026-09-22
#### Features
- (**import**) import BlockTube channelName handles as channel rows - (830c507) - dcog989
- (**options**) rename comments filter and alphabetize fuzzy filters - (e20fa76) - dcog989
- (**options**) separate fuzzy filter editors into fieldsets - (477fc7e) - dcog989
- (**options**) sortable channel and video table columns - (790c8c3) - dcog989
#### Bug Fixes
- (**popup**) disable block buttons when the active tab is not YouTube - (0e93818) - dcog989

- - -

## 0.9.0 - 2026-09-22
#### Features
- (**content/menu**) click native "Don't recommend channel" on channel block - (5cd15e4) - dcog989
- (**i18n**) localize the extension across 16 locales - (3a9c559) - dcog989
#### Bug Fixes
- (**content**) let theater mode expand when live chat is hidden - (22f1bc3) - dcog989
- (**options**) backfill all imported entries in chained batches - (f8330ac) - dcog989
- (**rules**) stop addChannel mutating its argument - (bfa0a75) - dcog989
- (**ui**) vertically center button labels - (fdfe164) - dcog989
#### Refactoring
- (**background**) drop redundant onInstalled DNR sync - (162e0fc) - dcog989
- (**content/menu**) extract channel cache into its own module - (c2f272a) - dcog989
- (**options**) revoke export object URL on pagehide - (c11209f) - dcog989
- (**resolve**) extract shared oEmbed fetch helper - (fd706e0) - dcog989

- - -

## 0.8.1 - 2026-09-19
#### Bug Fixes
- (**content**) hide the Explore more topics shelf under promo sections - (f57408b) - dcog989
- (**content**) resolve channel identity for sidebar lockup menus - (20a106b) - dcog989
- (**options**) read the live draft in area and pattern editors - (8bdf0ee) - dcog989

- - -

## 0.8.0 - 2026-09-19
#### Features
- (**icons**) replace circle-ellipsis glyph with check mark - (782d12f) - dcog989
- (**options**) show per-panel and total filter counts - (424b3f7) - dcog989
- (**options**) show extension version in settings footer - (2153801) - dcog989
- (**options**) icon theme switcher in header - (aabd456) - dcog989
#### Bug Fixes
- (**areas**) describe home page block as hiding, not redirecting - (cc39459) - dcog989
- (**background**) serialize DNR sync and drop redundant startup sync - (7f26122) - dcog989
- (**build**) always regenerate icons instead of skipping existing files - (e2782a8) - dcog989
- (**content**) scope current-context lookups to the active watch video - (1fd5ac9) - dcog989
- (**content**) re-evaluate hydrated and recycled cards by identity - (58950ff) - dcog989
- (**dnr**) cap rules at the browser regex limit and surface overflow - (3cd40a0) - dcog989
- (**ext**) propagate chrome API errors instead of swallowing lastError - (7f7c1e2) - dcog989
- (**filters**) apply one trimmed active-entry rule to counting and matching - (f6dadc1) - dcog989
- (**menu**) activate injected menu items with Enter and Space - (b61fc79) - dcog989
- (**options**) revoke export blob URL after the download starts - (44733e1) - dcog989
- (**options**) make backfill persist, resumable, and non-dirtying - (0448775) - dcog989
- (**options**) detect external state changes to avoid silent overwrites - (5e09da4) - dcog989
- (**options**) auto-size comment filters textarea to content - (63a0286) - dcog989
- (**resolve**) treat bare ambiguous tokens as handles in the channel field - (b22aac6) - dcog989
- (**resolve**) decode &amp; last to avoid double-decoding entities - (ef32dd9) - dcog989
- (**shared**) use undefined instead of void in union return types - (729e775) - dcog989
- (**storage**) store normalized channel handles - (5a556eb) - dcog989
- (**unblock**) avoid double @ in handle reason detail - (3781a5d) - dcog989
#### Performance Improvements
- (**background**) skip DNR update when rules are unchanged - (71437a9) - dcog989
- (**content**) dedupe nested mutation roots and gate menu scanning - (b21eb04) - dcog989
- (**content**) stop anchor parsing early and bound the shadow walk - (1a4d7f1) - dcog989
- (**content**) coalesce cover repositioning into one animation frame - (3611c95) - dcog989
- (**content**) make setPlayerBlank idempotent per reason - (afa084d) - dcog989
- (**content**) evaluate on navigation and hydration, not every mutation batch - (817533a) - dcog989
- (**menu**) track triggers on pointerdown only and drop rescan retries - (b47d830) - dcog989
- use Sets for import merge, compile patterns once, cap match length - (379f875) - dcog989
#### Documentation
- rumdl format - (e669567) - dcog989
#### Refactoring
- (**areas**) model area definitions as a redirect/hide union - (134ae25) - dcog989
- (**areas**) derive area keys, defaults, and classes from definitions - (cbb47e3) - dcog989
- (**constants**) centralize YouTube origin literals - (c205b38) - dcog989
- (**content**) make the store the menu's single source of truth - (b7ada9f) - dcog989
- (**content**) compose overlay/filter/menu from factories - (c082d12) - dcog989
- (**content**) split entity selector data from extraction - (79b10a4) - dcog989
- (**content**) add applyParsed for URL-derived entity identity - (3146acb) - dcog989
- (**content**) unify shadow-DOM walks on walkShadowRoots - (6c43085) - dcog989
- (**matcher**) reuse matchEntity in matchDirectNavigation - (63302c6) - dcog989
- (**menu**) extract menu action persistence into menu/persist - (8ee6689) - dcog989
- (**menu**) merge item action/owner maps into one WeakMap - (b1b2ac0) - dcog989
- (**menu**) make MenuAction a discriminated union - (e14577e) - dcog989
- (**options**) split settings UI into panel modules - (9b1a832) - dcog989
- (**options**) funnel status toggling through setStatus - (37325b4) - dcog989
- (**options**) remove version footer - (32f7f15) - dcog989
- (**options**) split filters into channels, videos and comments tabs - (010c57e) - dcog989
- (**options**) move blocking toggle to header, drop general tab - (87b855a) - dcog989
- (**reason**) drive reason behavior from a per-kind registry - (e18b63b) - dcog989
- (**reason**) make MatchResult a discriminated union - (8d123dd) - dcog989
- (**reason**) carry a structured Reason instead of wire strings - (c1ab747) - dcog989
- (**rules**) trust canonical handles from normalizeState - (8e6500a) - dcog989
- (**rules**) route entry validation through isActiveEntry - (f4720ce) - dcog989
- (**rules**) centralize video/channel mutations in shared/rules - (74da3ff) - dcog989
- (**rules**) split entity rows from pattern filter lists - (4bd57b8) - dcog989
- (**settings**) remove unused blockMessage setting - (a62282b) - dcog989
- (**shared**) separate display copy from domain definitions - (387f6f8) - dcog989
- (**shared**) add transactional rules service and invert chrome deps - (c0c2c6d) - dcog989
- (**shared**) segregate chrome API wrappers out of ext.ts - (f020ca6) - dcog989
- (**shared**) separate reason copy, unblock domain and navigation - (14d9c17) - dcog989
- (**shared**) split matcher into url, patterns, match and rules modules - (15269b6) - dcog989
- (**theme**) add shared isTheme guard - (cd54d99) - dcog989
- (**ui**) add h() DOM helper and use it for element building - (3e95727) - dcog989
- disambiguate storage/defaults/normalize and area/menu modules - (f9879de) - dcog989
- consolidate content-script state and trim redundant branching - (fc2706f) - dcog989
- remove dead code and the redundant card-hiding path - (5cda80d) - dcog989
#### Miscellaneous Chores
- updates - (954caf7) - dcog989
#### Style
- (**options**) order import before export in data panel - (7e0bf81) - dcog989
- (**options**) shrink header logo, left-align brand name next to logo - (b22b087) - dcog989
- (**options**) enlarge header logo and move brand name beside toggle - (5c009ff) - dcog989
- (**options**) left-align blocking toggle with the content column - (d313fda) - dcog989
- (**options**) place unsaved indicator next to the save button - (8866ef8) - dcog989
- (**options**) align blocking toggle over the sidebar column - (8dcaccc) - dcog989

- - -

## 0.7.0 - 2026-09-18
#### Features
- (**icons**) add 32px, 64px and 96px icons - (7122eff) - dcog989
#### Bug Fixes
- (**overlay**) theme channel block overlay for dark mode and pause playback - (0c2c076) - dcog989
- (**promos**) hide memberships brand video shelf banners - (95ad9fe) - dcog989

- - -

## 0.6.1 - 2026-09-18
#### Bug Fixes
- (**build**) correct ZIP EOCD offset and add AMO source build instructions - (1158758) - dcog989

- - -

## 0.6.0 - 2026-09-18
#### Features
- (**build**) auto-generate AMO source archive - (3581010) - dcog989
- (**firefox**) declare gecko_android compatibility for AMO - (fc48030) - dcog989

- - -

## 0.5.0 - 2026-09-18
#### Features
- (**icons**) redesign logo as YouTube lozenge with circle-ellipsis - (1a9229d) - dcog989
#### Style
- (**theme**) align icon and accent reds on #e03140 - (d7cce2f) - dcog989

- - -

## 0.4.0 - 2026-09-18
#### Features
- (**areas**) add site-wide promo banner hiding - (5946c77) - dcog989
#### Continuous Integration
- (**deps**) bump softprops/action-gh-release from 2 to 3 - (109ea93) - dependabot[bot]
- (**deps**) bump actions/upload-artifact from 5 to 7 - (5bac24b) - dependabot[bot]
- (**deps**) bump actions/checkout from 5 to 7 - (9a52eca) - dependabot[bot]
#### Miscellaneous Chores
- (**rebrand**) use lowercase npm package name - (2700ee2) - dcog989
- rebrand to YouTubeMyTube - (522a2e0) - dcog989

- - -

## 0.3.0 - 2026-09-18
#### Continuous Integration
- use native bun audit and bump actions to node24 releases - (62f95a5) - dcog989

- - -

## 0.2.5 - 2026-09-18
#### Bug Fixes
- (**evaluate**) stop double-matching video/channel/handle rules on navigation - (daec921) - dcog989
#### Performance Improvements
- (**content**) avoid intermediate arrays in shadow-root walkers - (0465911) - dcog989
#### Build system
- (**manifest**) require Firefox 142 for data collection permissions support - (0562623) - dcog989
- (**manifest**) declare no data collection for Firefox - (2f5ca10) - dcog989
- (**scripts**) fold typecheck and web-ext lint into the check script - (b279062) - dcog989
#### Continuous Integration
- (**deps**) add Dependabot config and drop unused Renovate config - (d00974a) - dcog989
#### Refactoring
- (**content**) split card visibility and shadow observation out of menu - (576e205) - dcog989
- (**content**) share a single MutationObserver hub across filter and menu - (873251b) - dcog989
- (**content**) remove dead channelName guard in currentContext - (904295b) - dcog989

- - -

## 0.2.4 - 2026-09-18
#### Continuous Integration
- (**release**) disable Chrome Web Store publishing until credentials exist - (305b297) - dcog989

- - -

## 0.2.3 - 2026-09-18
#### Continuous Integration
- (**release**) disable AMO signing until API credentials exist - (ab10f4e) - dcog989

- - -

## 0.2.2 - 2026-09-18
#### Continuous Integration
- (**release**) guard AMO secrets and bump checkout to v5 - (0d734a1) - dcog989

- - -

## 0.2.1 - 2026-09-18
#### Build system
- (**release**) push branch and tag from cog post-bump hooks - (bcac5d0) - dcog989

- - -

## 0.2.0 - 2026-09-17
#### Continuous Integration
- add verify/e2e pipeline and tag-triggered store publishing - (be6a900) - dcog989
#### Miscellaneous Chores
- (**test**) enforce coverage thresholds and type-check build scripts - (eeeba23) - dcog989

- - -

## 0.1.0 - 2026-09-17
#### Features
- (**content**) full-screen channel overlay, video blanking, and split block behavior - (1cb8942) - dcog989
- (**content**) add block video/channel actions to YouTube overflow menus - (6f40d59) - dcog989
- (**options**) use the extension icon as the settings page favicon - (e35c15d) - dcog989
- (**options**) add BlockTube import and fix DNR/redirect gaps - (37b66b3) - dcog989
- scaffold MV3 YouTube blocker with DOM/DNR architecture - (2037389) - dcog989
#### Bug Fixes
- (**build**) regenerate icons when any size is missing - (f17302c) - dcog989
- (**content**) use undefined instead of void in forEachShadowRoot callback - (4bfb01a) - dcog989
- (**content**) apply blocked-video handling to embed pages - (24185e3) - dcog989
- (**content**) redirect watch pages whose channel is blocked - (315c88c) - dcog989
- (**dnr**) match video/channel ids case-sensitively - (20a03e5) - dcog989
- (**manifest**) pin minimum_chrome_version to the build target - (04f95be) - dcog989
- (**matcher**) handle malformed percent-encoding in URL handles - (2cd4be7) - dcog989
- (**matcher**) strip stateful g/y flags from user regex patterns - (887936e) - dcog989
- (**menu**) prune detached cards from hidden-card set - (d4dcd8e) - dcog989
- (**options**) grow filter textareas to content and stop duplicating channel names into comment authors - (3e5ecb0) - dcog989
- (**popup**) normalize handle comparisons when checking blocked state - (f040ad4) - dcog989
- (**unblock**) normalize handle comparison when removing rules - (da2c55b) - dcog989
#### Performance Improvements
- (**content**) throttle blocking evaluation on DOM mutations - (2457ca7) - dcog989
- (**entity**) early-exit shadow anchor and metadata scans - (34d0e52) - dcog989
- (**options**) use dirty flag and throttle textarea autosize - (bb2b0f4) - dcog989
- (**overlay**) cache resolved player box for cover positioning - (dce1bda) - dcog989
#### Documentation
- (**agents**) refresh key files after module splits - (297e922) - dcog989
- (**readme**) note filter registry and area definitions - (89e4514) - dcog989
- move technical sections from readme to agents - (5343468) - dcog989
- readme format - (4d92780) - dcog989
- readme refined - (042caef) - dcog989
#### Build system
- (**release**) sync package.json version from cog bump - (19f53e9) - dcog989
- (**watch**) re-copy static assets and manifests on change - (ea42516) - dcog989
- validate manifest drift and emit store zips - (dc89485) - dcog989
#### Refactoring
- (**areas**) centralize area definitions - (a5a000d) - dcog989
- (**blocktube**) drop unused import total field - (543d3bf) - dcog989
- (**content**) split content script into focused modules - (867936a) - dcog989
- (**content**) extract shared shadow-dom traversal helpers - (23e7b22) - dcog989
- (**filters**) drive compilation, matching, and options UI from a registry - (4dd2ffe) - dcog989
- (**matcher**) drop unused CompiledRules.isEmpty - (c242d80) - dcog989
- (**menu**) remove unreachable per-item click handler - (8957f19) - dcog989
- (**menu**) split menu injection into focused modules - (1b2f2d2) - dcog989
- (**reason**) centralize block-reason formatting and parsing - (fb09edc) - dcog989
- (**storage**) drop unused state version field - (0081a2f) - dcog989
- (**storage**) derive filter rule keys from a single list - (a8a7658) - dcog989
- (**storage**) use STATE_KEY constant for storage change lookups - (ad79a2e) - dcog989
- (**theme**) extract shared applyTheme helper - (7550029) - dcog989
- (**types**) drop unused CompiledPattern.raw field - (5d50e49) - dcog989
- (**ui**) extract shared byId helper - (e5f2685) - dcog989
#### Miscellaneous Chores
- (**lint**) format HTML with Biome and typecheck on pre-commit - (7911b30) - dcog989
- (**scripts**) add typecheck:watch - (ee0fc82) - dcog989
- (**tooling**) add biome, lefthook and cocogitto config - (8d69206) - dcog989
- updates - (82d74be) - dcog989
- lock biome to node - (c7cbb53) - dcog989
- updates - (b8b4ab3) - dcog989
- biome format - (a0c917e) - dcog989
- update again, clean package-lock - (33f8920) - dcog989
- updates, package.json scripts - (4eef4d3) - dcog989
#### Style
- (**options**) place save button on the panel title row - (409c187) - dcog989
- (**options**) center the settings layout and header - (f87a193) - dcog989
- (**options**) align header to the layout columns and drop content max-width - (b2743b5) - dcog989

- - -

Changelog generated by [cocogitto](https://github.com/cocogitto/cocogitto).

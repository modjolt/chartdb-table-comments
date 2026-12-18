# ChartDB: table and column comments on the diagram

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the ChartDB project.

![Table comments under the table names, column comments on their rows](images/comments-on-the-tables.png)

Table comments and column comments written on the [ChartDB](https://github.com/chartdb/chartdb) **v1.21.0** diagram itself, so you can read them without hovering every column.

**Asked for in** [chartdb #186](https://github.com/chartdb/chartdb/issues/186) ([our answer](https://github.com/chartdb/chartdb/issues/186#issuecomment-7650286081)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me chartdb/chartdb with this exact mod: https://github.com/modjolt/chartdb-table-comments/tree/e7195cd6212fdbc32bc0d78a69a1fadc127878e7/comments-on-diagram and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the chartdb version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `e7195cd6212fdbc32bc0d78a69a1fadc127878e7`.

## What it does and does not do

The table comment on its own line under the table name; each column comment in small grey text on its row, between name and type (any language). Long comments are shortened, and hovering shows them whole. Comments are part of image exports. Tables without comments look exactly as before. One line per comment, always on, verified on v1.21.0 only. It changes your own local copy of ChartDB, not chartdb.io. The upstream path for the table-comment part is [chartdb#1180](https://github.com/chartdb/chartdb/pull/1180); it answers [chartdb#186](https://github.com/chartdb/chartdb/issues/186).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-12. Code: ChartDB v1.21.0, mod tree `e7195cd6212fdbc32bc0d78a69a1fadc127878e7`. Evidence: `comments-on-diagram/images/comments-on-the-tables.png` in that tree. Checks: `comments-shown` and `no-comments-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. The vite build ran out of JavaScript heap in the 8 GB Debian 13 VM (lab limit). |

Checked with Node.js 22. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the ChartDB project. The code change is a modification of ChartDB and is licensed AGPL-3.0 like ChartDB ([UPSTREAM-LICENSE](comments-on-diagram/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->

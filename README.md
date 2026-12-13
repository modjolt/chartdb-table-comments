# ChartDB: table and column comments on the diagram

> **Official ModJolt catalog mod.**

Table comments and column comments written on the [ChartDB](https://github.com/chartdb/chartdb) **v1.21.0** diagram itself, so you can read them without hovering every column.

![Table comments under the table names, column comments on their rows](images/comments-on-the-tables.png)

## Try this mod

Paste this into Claude Code on your Mac:

```text
Give me chartdb/chartdb with this exact mod: https://github.com/modjolt/chartdb-table-comments/tree/e7195cd6212fdbc32bc0d78a69a1fadc127878e7/comments-on-diagram and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.3.0-rc.23 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is d61b5f0a4ea73868d3a0e43f57cf1e1f7023357aa31bf9c51152476cabd07a4c. Use a fresh copy of the ChartDB version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `e7195cd6212fdbc32bc0d78a69a1fadc127878e7`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on an Apple-silicon Mac, Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), Google Chrome and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** the table comment on its own line under the table name; each column comment in small grey text on its row, between name and type (any language). Long comments are shortened, and hovering shows them whole. Comments are part of image exports. Tables without comments look exactly as before. One line per comment, always on, verified on v1.21.0 only. It changes your own local copy of ChartDB, not chartdb.io. The upstream path for the table-comment part is [chartdb#1180](https://github.com/chartdb/chartdb/pull/1180); it answers [chartdb#186](https://github.com/chartdb/chartdb/issues/186).

**[What it changes, its checks and evidence →](comments-on-diagram/README.md)** · Problems with this mod: open an issue here (no tokens, private schemas or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the ChartDB project. The code change is a modification of ChartDB and is licensed AGPL-3.0 like ChartDB ([UPSTREAM-LICENSE](comments-on-diagram/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of ChartDB, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*

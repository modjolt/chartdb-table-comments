# chartdb/chartdb: See table and column comments written on the ChartDB diagram

_In the author's words:_ Show table comments and column comments on the table diagram (chartdb issue #186: 'I would like to see table comments and column comments on the table diagram'): the table comment written under the table name and each column comment written on its column row, readable without hovering and included in image exports; tables without comments look exactly as before.

## What it does

**Benefit:** the comments you gave your tables and columns are written on the ChartDB diagram itself, so you can read the diagram without hovering over every column. The table comment is shown on its own line under the table name; each column comment is shown in small grey text on the column's row, between the column name and its type. Long comments are shortened to the table's width (with "…"); hovering one shows it whole, and the table's own *expand* button gives it more room. Because the comments are part of the table drawing, they are also in the image exports (**Actions > Export as**; SVG is checked, PNG and JPG are made from the same drawing but not checked). In stock ChartDB v1.21.0 a column comment is only a small speech-bubble icon with a tooltip, and a table comment is not shown on the diagram at all (only in the side panel).

Answers [chartdb/chartdb#186 "I would like to see table comments and column comments on the table diagram"](https://github.com/chartdb/chartdb/issues/186) (continued from [#108](https://github.com/chartdb/chartdb/issues/108)). One commenter there points out that this matters most where the comments are in another language than the column names.

![After: table comments under the table names, column comments on their rows (a Chinese comment among them)](images/comments-on-the-tables.png)

![Hovering a shortened comment shows it whole](images/hover-shows-whole-comment.png)

- **Verified on:** ChartDB **v1.21.0** (commit `ee95448d154c`), Node 22.22.1.
- **Tables without comments are unchanged:** no extra line, same size, same markup as stock.
- **Diagram layout:** a table with a comment is one short line (24 px) taller; ChartDB's own height estimate (used when arranging tables and areas) counts that line.

**Checks** (headless Chrome against the built app; the diagram is made the documented way: *New diagram > PostgreSQL*, a DBML script pasted into the import box through the real clipboard, *Import*):

- `comments-shown` (proof, fails without the mod): a `users` table with a table note and three column notes (one in Chinese) and an `orders` table without notes. Without hovering, the table comment must be written on the `users` node, above its columns, visible (not hidden, transparent, covered or cut off); each column comment must be written on its own column's row, visible, without cutting off the column name; the short comment must be whole. The `orders` table must be drawn exactly as stock. The app's own *Export as > SVG* must contain the table comment and every column comment. After a reload everything is checked again.
- `no-comments-unchanged` (guard): the same two tables without any notes. Every table node (size, text, and its markup with the random ids taken out) and the SVG export (size and text) must equal what stock v1.21.0 produced with the same script (`checks/stock-nocomments.json`).
- The app's own tests (`modjolt test`: the whole vitest suite, 109 files, 842 tests) pass on untouched v1.21.0 and with the mod, with no new failures. Also clean: `tsc -b`, `eslint --max-warnings 0` and `prettier --check` on the touched files.

**Limits**

- Comments are shown on one line each; line breaks inside a comment show as spaces on the diagram (the hover tooltip keeps them). Long comments are shortened to the table width, also in image exports.
- Always on: there is no setting to hide the comments again (stock's icon-only view). A diagram that relies on many long comments gets busier.
- The DBML import of ChartDB itself drops a table note written on the table line (`Table t [note: '...']`); write it as a `Note: '...'` line inside the table (this is upstream behaviour, not changed by the mod).
- Dark mode and the table edit mode were looked at by code only, not by a check.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export comments-on-diagram --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/lib/domain/db-table.ts`
- `src/pages/editor-page/canvas/table-node/table-node-field.tsx`
- `src/pages/editor-page/canvas/table-node/table-node.tsx`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/chartdb/chartdb.git |
| Base / mod version | v1.21.0 (`ee95448d154c`) / mod `513c7f024f3f` |
| Last tested | VERIFIED on v1.21.0 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `comments-shown` (fail without the mod, pass with it); guards: `no-comments-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: the whole vitest suite (109 files, 842 tests) passes, no failures added against untouched v1.21.0 |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep comments-on-diagram as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update chartdb/chartdb or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- ChartDB is made by the ChartDB authors and contributors (AGPL-3.0). The request is #186 (and #108) by HidekiSugimoto189.
- Prior work on the same request: chartdb#1180 by Asish Kumar (officialasishkumar), open at the time of writing, adds an icon with a tooltip for the table comment next to the table name, the way stock ChartDB already shows column comments. If it is merged, that is the upstream path for the table comment; this mod goes further by writing both kinds of comment on the diagram, so they can be read at a glance and appear in image exports.
- Upstream: [chartdb/chartdb](https://github.com/chartdb/chartdb.git), AGPL-3.0; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of chartdb/chartdb and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the chartdb/chartdb project. Made with ModJolt (this line may be removed; licence notices stay).

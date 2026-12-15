# Lotusmirk left location menu: how to add it to a 3DVista export

Works on any web export of the Mangrul / Joaquim & Seema Farm House tour, including a fresh "Web export Rev 15Dec".
It never edits script.js, script_general.js or script_mobile.js. It reads the scenes from the running player (`window.tour`).

## Files (drop in next to index.htm)
- `lm-left-menu.css`
- `lm-left-menu.js`

## 1. Copy the two files
Copy both files into the export folder, in the same folder as `index.htm`.

## 2. Add two lines to index.htm
In `<head>`, after the `fonts.css` line (anywhere in `<head>` is fine):

    <link rel="stylesheet" href="lm-left-menu.css">

Just before `</body>`:

    <script src="lm-left-menu.js" defer></script>

That is the only edit. The menu appears at the top left once the tour has loaded; on phones (width 760 px or less) it is a collapsed "Locations" button that opens a drawer.

## 3. How it finds the scenes
- It picks the playlist that holds the most panoramas (the main playlist) and lists each panorama in it.
- Each scene is matched to a menu entry by its **panorama id** first (the `panorama_XXXXXXXX_...` ids are kept by 3DVista when the same project is re-exported), then by a **label pattern** as a fallback.
- Any scene that is NOT in the list (for example a new panorama added for Rev 15Dec) is added at the end of the menu under its own 3DVista label. Nothing is lost.
- A scene in the list that no longer exists is skipped.
- Clicking an entry sets the playlist's `selectedIndex`, which is what the tour's own hotspots do. The current scene is highlighted, including when a hotspot or the thumbnail strip changes the scene.

## 4. Renaming, reordering, adding names
Edit the `LOCATIONS` array at the top of `lm-left-menu.js`. One line per scene: `{ id: 'panorama_...', name: 'Shown in the menu', match: /label pattern/i }`. The array order is the menu order. The menu title is the `TITLE` constant.

## 5. Checks after adding to a new export
1. Serve the folder (for example `python3 -m http.server`) and open `index.htm`.
2. The menu lists every scene; click each one and confirm the right panorama opens and the entry turns amber.
3. Click a hotspot inside the tour; the highlight should follow.
4. Resize to about 390 px wide: only the "Locations" button shows; tap it, pick a scene, the drawer closes.
5. Open the browser console: no `lm-left-menu` warning. If you see "tour player not found, menu not shown", the export no longer exposes `window.tour`; check that `script.js` still contains `var tour;`.

## 6. Things to know
- The menu uses z-index 50/51 on `document.body`, above the 3DVista viewer. If the Rev 15Dec overlay is also pinned to the top-left corner, change `left`/`top` in `#lm-menu` (in the CSS).
- Remove it by deleting the two lines from index.htm; nothing else was changed.
- The tour's own top-right scene label shows the 3DVista scene names (for example "North Side 50 m"). The menu shows the friendlier names above. To make them match, rename the scenes in the 3DVista project.
- "Road Towards Farmhous" fix: in the 11/15 Dec build the text image `HS_0giundql_en.webp` is cut off ("Farmhous"). It was fixed in the preview by pointing `locale/en.txt` (key `imlevel_1D71B4ED_083B_DC77_418B_F14F4A997A7F.url`) at an SVG, `media/panorama_08B5401A_06FE_89CE_418C_5C4740BDFCC2_HS_0giundql_en.svg`. In the 3DVista project, the clean fix is to retype that text overlay as "Farmhouse". A fresh export will overwrite the locale line, so check that label again.

# Bath Street Market digital menu boards

## First installation

Extract the provided ZIP. Upload the four folders below into the root of the
existing BathStreetMarket GitHub Pages publishing source (the same location
as its current `index.html`). Keep the old site files in place.

- `tv1-menu/`
- `tv2-menu/`
- `promotional/`
- `signage-assets/`

This file is optional. Do not replace the marketing homepage, existing assets,
or Pages settings. If your site is published from a `/docs` folder, upload
these four folders into that folder instead of the repository root.

## URLs

- https://bathstreetmarket.github.io/BathStreetMarket/tv1-menu/
- https://bathstreetmarket.github.io/BathStreetMarket/tv2-menu/
- https://bathstreetmarket.github.io/BathStreetMarket/promotional/

On each TV, connect to Wi-Fi with internet access and open its matching URL
in Chrome or the compatible signage browser. Click the display or press F
to request browser fullscreen. Actual fullscreen and automatic startup are
dependent on the Canlarriz firmware. Playlists repeat the menu for 60 seconds,
then the drinks promotion for 8 seconds by default.

## Promotion updates

Open the hosted promotional page on a phone or computer. Change times, select
TVs, add your own images, enable/disable or reorder the promotions. Download
the update ZIP and extract it. Upload its `signage-assets` folder into the
same GitHub Pages publishing source and commit, merging rather than deleting
existing files. The archive contains the updated `playlist.json` and only
new image files; previous menu and promotion images stay in the repository.

The TV pages check the playlist every 30 seconds. GitHub deployment and CDN
caching may take longer. Already-loaded pages continue attempting to play the
last fetched playlist during connection problems, but playback after a reload
or restart without internet is not guaranteed. Reload when first deploying.

The manager is a public static draft editor, not an authenticated backend.
Only people who can commit to the GitHub repository can publish changes.
Do not put secrets or private information in this public repository.

All images are native 3840 x 720 PNGs, with accurate aspect-ratio fitting.
For future price edits, replace the menu image with an updated export and
reload the corresponding page. The menu images preserve the approved design.

# FoxSDR OBS screens for Broken Antenna

Stream screens for OBS in the FoxSDR brand colours, with the Broken Antenna
YouTube channel (@Broken-Antenna) shown beside the FoxSDR logo.

There are two versions of the first screens. They are the same apart from how
the channel is shown. There is also a third folder, the tracking display:

| Folder | Channel shown as |
| --- | --- |
| `youtube-icon/` | The YouTube play icon, then the channel name and handle |
| `channel-picture/` | The Broken Antenna channel picture, then the name, with a small YouTube icon beside the handle |
| `tracking/` | A moving map with planes, boats and satellites (see below) |

The `youtube-icon/` and `channel-picture/` folders hold the same files:

| File | What it is |
| --- | --- |
| `starting-soon.html` | Full screen, "Starting soon", animated spectrum and waterfall |
| `be-right-back.html` | Full screen, "Be right back" |
| `stream-ending.html` | Full screen, "Thanks for watching" |
| `overlay.html` | Transparent, one bar along the bottom to sit over the FoxSDR window |
| `png/*.png` | The same four as still 1920x1080 pictures (the overlay PNG is transparent) |

## Using them in OBS

Animated: add a Browser source, turn on **Local file**, choose one of the
`.html` files, and set **Width** 1920 and **Height** 1080. Any other size works
too; the page scales itself to fit. Keep each folder together, because the
pages load `config.js`, `screen.css`, `screen.js` and `assets/` from it.

Still picture: add an image source and choose a file from `png/`.

The property names above (Local file, Width, Height) are from the OBS knowledge
base page for the Browser source. The screens were checked in Chrome, not inside
OBS itself, so please say if anything looks wrong there.

## Tracking display (`tracking/`)

A map with planes, boats and satellites. Your channel is on the left. A card at
the top right follows one target at a time. FoxSDR is in the bottom bar.

| File | What it is |
| --- | --- |
| `tracker-starting-soon.html` | "Starting soon" |
| `tracker-be-right-back.html` | "Be right back" |
| `tracker-stream-ending.html` | "Thanks for watching" |
| `tracker-background.html` | No title. Use it behind other sources |
| `png/*.png` | The same four as still pictures |

**The planes, boats and satellites are not real.** The page draws them. They are
not received by a radio and they are not live data. The map is invented too.

Add it to OBS in the same way (Browser source, Local file, 1920 by 1080). Keep
the folder together.

Titles, channel name and address come from `config.js`, as above. The `tracker`
part of `config.js` has these:

| Setting | What it does |
| --- | --- |
| `channelImage` | The channel picture |
| `poweredBy` | The words before the FoxSDR logo |
| `simNote` | The small "Simulated display" line. `""` hides it |
| `stationLabel` | The letters under the antenna on the map |

## Changing the words

Edit `config.js` in the folder you use: channel name and handle, the title and
the line under it for each screen, and `overlayText` for text in the middle of
the overlay bar (for example the frequency on air). Then refresh the source in
OBS. The `png/` stills do not change when you edit `config.js`.

`channelImage` in `config.js` is the only difference between the two folders:
empty (`""`) shows the YouTube icon, a file path shows that picture.

## Credits

The Nunito font is under the SIL Open Font Licence (`assets/OFL-Nunito.txt`).
The spectrum and waterfall are drawn by `screen.js` and are not real signals.
The map and targets are drawn by `tracker.js` and are not real either.

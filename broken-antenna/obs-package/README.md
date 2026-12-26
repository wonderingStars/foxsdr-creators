# Broken Antenna OBS package

Screens, overlays, a transition and banners for your live stream.
It was checked in Google Chrome. It was **not** checked inside OBS.

**The planes and the radar in the background are decoration. They are not live flight data.**

Unzip the whole folder first. Keep all files together.

## Files

| File | What it is for |
|---|---|
| `starting-soon.html` | Full screen: "Starting soon". Animated. |
| `be-right-back.html` | Full screen: "Be right back". Animated. |
| `stream-ending.html` | Full screen: "Thanks for watching". Animated. |
| `background.html` | Animated background with your name, no title. Put other sources on top. |
| `overlay-bar.html` | Bar along the bottom. Transparent above the bar. |
| `overlay-corner.html` | Small logo badge in one corner. |
| `overlay-lower-third.html` | Title strip near the bottom left ("LIVE ATC"). |
| `overlay-ticker.html` | Scrolling text along the bottom. |
| `overlay-frame.html` | Thin teal frame around the picture. |
| `png/` | A still picture of each page above. Overlay pictures are transparent. |
| `transition/stinger.webm` | Scene transition (teal wipe with your logo), 1.2 seconds. |
| `banners/broken-antenna-banner-transparent-1920x480.png` | Banner with white letters, for dark places. |
| `banners/broken-antenna-banner-transparent-dark-text-1920x480.png` | Banner with dark letters, for light places. |
| `banners/broken-antenna-logo-circle-1024.png` | Your round picture. |
| `config.js` | All words and settings. Edit this file. |
| `app.js`, `core.js`, `backdrop.js`, `shapes.js`, `style.css` | How the pages work. Do not edit. |
| `assets/` | Font, font licence, logo pictures. |
| `README.md` | This file. |
| `README-ko.md` | This file in Korean. |

## Show a page in OBS (animated)

1. In **Sources**, add a **Browser** source.
2. Turn on **Local file** and choose the `.html` file.
3. Set **Width** to `1920` and **Height** to `1080`.

The overlays are transparent, so put them above your radio or map source.

The bar, the ticker and a bottom corner badge use the same place. Use one of them at the bottom at a time.

## Show a still picture

Add an **Image** source and choose a file from `png/`. A still does not move.
The still pictures keep the original words. Editing `config.js` changes the `.html` pages only.

## Use the transition

1. In the **Scene Transitions** panel, click the **+** button (Add Configurable Transition) and choose **Stinger**.
2. Give it a name.
3. In **Video File**, choose `transition/stinger.webm`.
4. Set **Transition Point Type** to **Time**.
5. Set **Transition Point** to `600` (milliseconds).

These names come from the OBS program files. Your OBS version may look a little different.

## Change the words

1. Open `config.js` with Notepad.
2. Change only the text between the quote marks `" "`. Keep the commas.
3. Save the file.
4. In OBS, refresh the Browser source (or close and open OBS).

You can write Korean. Save the file as **UTF-8**.
Long titles become smaller to fit.
If a page shows nothing after an edit, a quote mark or comma is probably missing.

Useful settings:

- `barText`: text in the middle of the bottom bar, for example a frequency.
- `cornerPosition`: `top-left`, `top-right`, `bottom-left` or `bottom-right`.
- `cornerBacking`: `true` or `false` (dark shape behind the badge).
- `lowerThird.hideAfterSeconds`: `0` keeps the strip on screen.
- `ticker.messages` and `ticker.pixelsPerSecond`: the scrolling text and its speed.

## Credits

- Font: **Nunito**, SIL Open Font License. See `assets/OFL-Nunito.txt`.
- Received with **FoxSDR** (foxsdr.com).

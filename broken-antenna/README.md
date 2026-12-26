# Broken Antenna

OBS files for the Broken Antenna channel
([youtube.com/@Broken-Antenna](https://www.youtube.com/@Broken-Antenna)),
"ATC Flight Tracker": live air traffic control streams received with FoxSDR.

There are two sets.

| Folder | What it is |
| --- | --- |
| [`obs-package/`](obs-package/) | The Broken Antenna package in the channel's own teal design: four full screens, five overlays, a scene transition and the banners. Has a Korean guide, [`README-ko.md`](obs-package/README-ko.md). |
| [`foxsdr-screens/`](foxsdr-screens/) | Screens in the FoxSDR design that show FoxSDR and Broken Antenna together, plus a tracking display with planes, boats and satellites. |

Each folder has a `README.md` with the full file list and the OBS steps.

## obs-package

![Starting soon](obs-package/png/starting-soon.png)

| Part | Files |
| --- | --- |
| Full screens | `starting-soon.html`, `be-right-back.html`, `stream-ending.html`, `background.html` |
| Overlays (transparent) | `overlay-bar.html`, `overlay-corner.html`, `overlay-lower-third.html`, `overlay-ticker.html`, `overlay-frame.html` |
| Scene transition | `transition/stinger.webm` |
| Banners | `banners/` |
| Still pictures of every page | `png/` |

The transparent banner:

![Broken Antenna banner](obs-package/banners/broken-antenna-banner-transparent-dark-text-1920x480.png)

## foxsdr-screens

![Tracking display](foxsdr-screens/tracking/png/tracker-starting-soon.png)

| Folder | What it is |
| --- | --- |
| `youtube-icon/` | Starting soon, Be right back, Thanks for watching and a bottom bar. The channel is shown with the YouTube icon. |
| `channel-picture/` | The same screens. The channel is shown with its picture. |
| `tracking/` | A moving map with planes, boats and satellites. It is a simulation, not live data. |

## Things to know

- Change the words in the `config.js` file of the folder you use.
- The screens were checked in Google Chrome. They were not checked inside OBS.

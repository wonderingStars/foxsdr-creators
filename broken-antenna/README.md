# Broken Antenna

OBS files for the Broken Antenna channel
([youtube.com/@Broken-Antenna](https://www.youtube.com/@Broken-Antenna)),
"ATC Flight Tracker": live air traffic control streams received with FoxSDR.

There are three sets.

| Folder | What it is |
| --- | --- |
| [`obs-package/`](obs-package/) | The Broken Antenna package in the channel's own teal design: four full screens, five overlays, a scene transition and the banners. Has a Korean guide, [`README-ko.md`](obs-package/README-ko.md). |
| [`foxsdr-screens/`](foxsdr-screens/) | Screens in the FoxSDR design that show FoxSDR and Broken Antenna together, plus a tracking display with planes, boats and satellites. |
| [`seasonal-banners/`](seasonal-banners/) | Banners for twelve seasons and festivals, in the channel's own name with no FoxSDR branding. Has a Korean guide, [`README-ko.md`](seasonal-banners/README-ko.md). |

Each folder has a `README.md` with the full file list and how to use it.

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

## seasonal-banners

![All twelve seasonal YouTube banners](seasonal-banners/preview-all.jpg)

New Year, Seollal, Valentine's Day, spring, Easter, Buddha's Birthday, summer,
Chuseok, autumn, Halloween, Christmas and winter. Each has a folder with:

| File | What it is |
| --- | --- |
| `youtube-header-2560x1440.jpg` | Channel banner image for YouTube |
| `obs-banner-1920x480.png` | Transparent banner, light lettering, for dark scenes |
| `obs-banner-dark-text-1920x480.png` | Transparent banner, dark lettering, for light scenes |

![Christmas banner](seasonal-banners/11-christmas/obs-banner-dark-text-1920x480.png)

## Things to know

- To change the words on the screens and overlays, edit the `config.js` file of
  the folder you use. The banners are finished pictures.
- The flight labels on the seasonal banners are made up.
- The screens were checked in Google Chrome. They were not checked inside OBS.

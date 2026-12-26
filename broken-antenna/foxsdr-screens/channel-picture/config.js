// Text shown on every FoxSDR OBS screen. Edit here, then refresh the source in OBS.
window.SCREEN_CONFIG = {
  site: "foxsdr.com",

  // The YouTube channel shown beside FoxSDR.
  channelName: "Broken Antenna",
  channelHandle: "@Broken-Antenna",
  channelUrl: "youtube.com/@Broken-Antenna",

  // Channel picture shown beside the name. Leave empty ("") to show the YouTube icon instead.
  channelImage: "assets/broken-antenna.png",

  // Large title and the line under it, per screen.
  screens: {
    starting: { title: "Starting soon",       sub: "The stream begins in a moment." },
    brb:      { title: "Be right back",       sub: "Stay tuned." },
    ending:   { title: "Thanks for watching", sub: "Subscribe to Broken Antenna on YouTube." }
  },

  // Optional text in the middle of the overlay bar, for example the frequency on air.
  overlayText: "",

  // The tracking display screens (tracker-*.html). The planes, boats and
  // satellites are drawn by the page. They are not live data.
  tracker: {
    channelImage: "assets/broken-antenna.png",
    poweredBy: "Received with",
    simNote: "Simulated display",   // leave empty ("") to hide
    stationLabel: "RX"
  }
};

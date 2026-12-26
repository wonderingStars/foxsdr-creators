// Words and options for every Broken Antenna screen.
// Edit the text between the quote marks, save, then refresh the source in OBS.
window.BA_CONFIG = {
  // The channel name. The second word is shown in teal.
  nameFirst: "Broken",
  nameSecond: "Antenna",
  // The line under the name.
  tagline: "ATC Flight Tracker",
  // Shown on the right of the bottom line on the full screens.
  channelUrl: "youtube.com/@Broken-Antenna",

  // The FoxSDR credit.
  receivedWith: "Received with",
  site: "foxsdr.com",

  // Big title and the line under it, for each full screen.
  screens: {
    starting: { title: "Starting soon",       sub: "The stream begins in a moment." },
    brb:      { title: "Be right back",       sub: "Stay tuned." },
    ending:   { title: "Thanks for watching", sub: "Subscribe to Broken Antenna on YouTube." }
  },

  // Moving planes and radar behind the full screens. It is decoration, not live data.
  backdrop: {
    seed: 11          // any whole number; another number gives other flight paths
  },

  // Text in the middle of the bottom bar, for example a frequency. "" shows nothing.
  barText: "",

  // Corner badge: "top-left", "top-right", "bottom-left" or "bottom-right".
  cornerPosition: "top-right",
  // true puts a dark rounded shape behind the badge. false shows no shape.
  cornerBacking: true,

  // Lower third (the name strip near the bottom left).
  lowerThird: {
    title: "LIVE ATC",
    sub: "Seoul Gimpo Airport",
    hideAfterSeconds: 0,      // 0 = always shown. 10 = hide after 10 seconds.
    returnAfterSeconds: 30    // after hiding, come back after this time (0 = stay hidden)
  },

  // Scrolling line along the bottom.
  ticker: {
    messages: [
      "Live ATC received with FoxSDR",
      "Subscribe to Broken Antenna on YouTube",
      "foxsdr.com"
    ],
    pixelsPerSecond: 90       // bigger = faster
  }
};

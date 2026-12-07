(window.ATLAS_REGISTRATIONS ||= {})["liu-song"] = {
  start: 420, end: 479,
  load: year => import("./song-qi-model.mjs").then(model => model.loadMap("liu-song", year))
};

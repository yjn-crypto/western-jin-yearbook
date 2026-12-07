(window.ATLAS_REGISTRATIONS ||= {})["southern-qi"] = {
  start: 479, end: 502,
  load: year => import("./song-qi-model.mjs").then(model => model.loadMap("southern-qi", year))
};

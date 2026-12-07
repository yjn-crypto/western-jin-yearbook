(window.ATLAS_REGISTRATIONS ||= {})["western-jin"] = {
  start: 266, end: 316,
  load: year => import("./jin-model.mjs").then(model => model.loadMap("western-jin", year))
};

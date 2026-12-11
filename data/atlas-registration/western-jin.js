(window.ATLAS_REGISTRATIONS ||= {})["western-jin"] = {
  start: 266, end: 316,
  load: year => import("./jin-model.mjs?v=20261212b").then(model => model.loadMap("western-jin", year))
};

(window.ATLAS_REGISTRATIONS ||= {})["eastern-jin"] = {
  start: 317, end: 420,
  load: year => import("./jin-model.mjs?v=20261212b").then(model => model.loadMap("eastern-jin", year))
};

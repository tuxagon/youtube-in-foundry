globalThis.foundry = {
  applications: {
    api: {
      ApplicationV2: class {},
      HandlebarsApplicationMixin: (Base) => class extends Base {},
      DialogV2: class {},
    },
  },
  utils: {
    randomID: () => "stub-id",
    escapeHTML: (s) => String(s ?? ""),
    deepClone: (o) => JSON.parse(JSON.stringify(o)),
  },
};

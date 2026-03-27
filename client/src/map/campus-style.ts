import type { StyleSpecification } from "maplibre-gl";

// The map uses a custom raster style so the campus map can render without a hosted-token dependency.

export const smartCampusMapStyle: StyleSpecification = {
  version: 8,
  name: "Smart Campus Raster",
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    osm: {
      type: "raster",
      tiles: [
        "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm-base",
      type: "raster",
      source: "osm",
      paint: {
        "raster-saturation": -0.65,
        "raster-contrast": 0.18,
        "raster-brightness-min": 0.08,
        "raster-brightness-max": 0.9,
      },
    },
  ],
};

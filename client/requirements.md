## Packages
react-leaflet | Map rendering for the campus navigator
leaflet | Core map library required by react-leaflet
@types/leaflet | TypeScript definitions for leaflet
framer-motion | Futuristic layout animations and micro-interactions

## Notes
- Leaflet CSS will be imported directly in index.css from unpkg to avoid build configuration issues.
- We will register a Service Worker directly in main.tsx/App.tsx for the PWA offline functionality.
- The map tiles will use a CSS filter invert to match the dark neon futuristic aesthetic without needing a specialized tile server.

# Atmospheric Classifier

A simple weather viewer that fetches current conditions for any coordinates and shows them in a mobile-friendly layout.

## Run Locally

```bash
npm install
npm start
```

Visit [http://localhost:3000](http://localhost:3000). Allow location access to auto-fill your position or enter latitude/longitude yourself.

## Data Sources

- [Open‑Meteo](https://api.open-meteo.com/) – temperature, cloud cover, wind
- [timeapi.io](https://timeapi.io/) – local time for the coordinates
- [Nominatim](https://nominatim.openstreetmap.org/) – reverse geocoding

No API keys needed.

## Files

- `weather_visualizer.html` – page markup
- `styles.css` – custom styles and animations
- `weather_classifier.js` – fetch logic, classification helpers, UI updates

## Highlights

- Mobile-first UI with quick validation
- Geolocation prefill (falls back to NYC)
- Animated sky that reacts to cloud cover
- Temperature, cloud, and wind classifications at a glance

Enjoy exploring the weather!


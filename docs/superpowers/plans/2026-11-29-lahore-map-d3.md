# Lahore Map + D3 Sector Chart Implementation Plan

> **For agentic workers:** Implement task-by-task. User requested no further approval gates.

**Goal:** Stable tehsil codes, basemap toggle, choropleth metadata/legend, and D3 sector chart.

**Architecture:** Registry joins GeoJSON codes to record tehsil names; Leaflet keeps OSM/Carto or bare polygons; SectorChart swaps CSS bars for D3 while preserving filter callbacks.

**Tech Stack:** React 19, Leaflet, D3, TypeScript, Vite

## Global Constraints

- No Mapbox/MapLibre
- URL `tehsil` param stays display names
- Lahore-only ADM3 (5 tehsils + district-wide bucket)
- Do not fabricate historical boundaries

---

### Task 1: Tehsil registry

- [x] Add `src/data/tehsilRegistry.ts`
- [x] Ensure GeoJSON has `tehsil_code`

### Task 2: Map upgrades

- [x] Basemap Streets / Boundaries toggle
- [x] Legend + indicator metadata; no-data fill
- [x] Join fills via registry codes

### Task 3: D3 SectorChart

- [x] `npm install d3 @types/d3`
- [x] Rewrite bars with D3 enter/update/exit
- [x] Preserve scope tabs, selection, a11y, footer

### Task 4: Verify

- [x] `npm run lint` / smoke `npm run dev`

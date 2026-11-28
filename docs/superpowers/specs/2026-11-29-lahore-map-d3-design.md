# Lahore Map Integrity + D3 Sector Chart

**Date:** 2026-11-29  
**Status:** Approved for implementation (user: option B, implement without further gates)

## Goal

Bring Lahore Spend maps closer to civic GIS guidelines without expanding beyond Lahore: stable tehsil codes, OSM vs boundaries-only basemap, documented choropleth indicator (missing ≠ zero), and a D3 sector spending chart that stays linked to existing filters.

## Scope

### In
- Tehsil registry with stable codes; GeoJSON `tehsil_code`
- Leaflet basemap toggle: Streets (Carto/OSM) vs Boundaries only
- Choropleth legend + indicator metadata; no-data fill distinct from low values
- Rewrite `SectorChart` bars with D3 (transitions, same click-to-filter UX)
- Keep URL share params using display tehsil names (no broken links)

### Out
- Mapbox / MapLibre
- ADM1 / ADM2 / province-wide layers
- D3 rewrite of InsightsPanel
- Historical boundary interpolation
- Changing verified tender/ADP record payloads beyond optional code lookups in UI

## Data architecture

| Layer | Role |
|---|---|
| `src/data/tehsilRegistry.ts` | Stable codes ↔ labels; ADM3 under Lahore district |
| `src/data/lahoreTehsilsGeo.json` | Boundaries only (`tehsil`, `tehsil_code`, centers) |
| `lahore_public_money_verified.json` | Stats; join via tehsil **name** (existing field), resolve code via registry |

Join rule: never invent codes on records; map `record.tehsil || 'Lahore District-Wide'` → registry. Missing locality stays `LHR-DISTRICT` (list-only, no polygon).

## Map behaviour

- Choropleth indicator: **Total published amount (PKR)** for filtered records tagged to that tehsil.
- Unit: PKR. Coverage: verified FY 2026–27 ADP schemes + multi-year tenders in the local archive.
- Source: PSCA / LDA / WASA / LWMC / IDAP notices and Punjab ADP books (same as app footer).
- Fill: no tagged records → hatched/grey “No data”; else sequential greens by relative total.
- Click polygon → set tehsil filter (toggle off if same). Side list unchanged.
- Basemap: Streets shows Carto Positron + OSM attribution; Boundaries only removes tiles.

## Sector chart (D3)

- Horizontal bars for sector totals under current explorer filters + local All/Tenders/Schemes scope.
- Click bar → `onSelectSector` (same as today). Selection highlight + clear/jump-to-ledger footer retained.
- Keyboard: each bar remains a focusable control (`button` overlay or `role="button"` with key handlers).
- Source line unchanged.

## Success criteria

1. GeoJSON features expose `tehsil_code`; map joins via registry.
2. User can switch Streets / Boundaries only without remounting the map wrongly.
3. Legend + indicator metadata visible; empty tehsils read as no data.
4. Sector chart rendered with D3; filters still sync map/tables/KPIs.
5. No new Mapbox/MapLibre dependency.

# UI Simplicity Pass (Keep Depth)

**Date:** 2026-11-29  
**Status:** Implementing (user: work on simplicity without further gates)

## Goal

Same verified depth (KPIs, map, YoY, ledger, sources) with calmer UI: less competing chrome, progressive disclosure for methodology, clearer hierarchy.

## Principles

1. One primary action zone per viewport section
2. Methodology / sources available but collapsed by default
3. Fewer duplicate nav paths
4. Keep filters and data; quiet the packaging

## Changes

- Hero: shorter lead; dataset note as one line + details; utilities live mainly in header
- Header: lang + glossary; tighter nav (Overview · Explore · Records)
- KPIs: number-first cards; drop per-card source strips; one shared source line
- Budget band: summary first; methodology in `<details>`
- Map: indicator metadata in `<details>`; shorter toolbar copy
- Explorer/filter chrome: lighter borders, shorter tab labels
- Mobile jump: fewer chips

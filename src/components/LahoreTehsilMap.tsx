import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Check, Link2, MapPin, RotateCcw } from 'lucide-react';
import lahoreGeo from '../data/lahoreTehsilsGeo.json';
import {
  BOUNDARY_TEHSIL_NAMES,
  CHOROPLETH_INDICATOR,
  resolveTehsilName,
  tehsilCodeFromName,
} from '../data/tehsilRegistry';
import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import { formatPkrCompact } from '../utils/formatters';

interface LahoreTehsilMapProps {
  records: PublicMoneyRecord[];
  allRecordsById: Map<string, PublicMoneyRecord>;
  selectedTehsil: string;
  onSelectTehsil: (tehsil: string) => void;
  onSelectCorridor: (corridorQuery: string) => void;
  onSelectRecord: (record: PublicMoneyRecord) => void;
  onJumpToLedger?: () => void;
  lang: Lang;
}

interface FlagshipSite {
  recordId: string;
  label: string;
  lat: number;
  lon: number;
  kind: 'tender' | 'scheme';
}

type BasemapMode = 'streets' | 'boundaries';

type TehsilStats = {
  count: number;
  totalPkr: number;
  tenders: number;
  schemes: number;
};

// Verified real-world coordinates of flagship Lahore project sites & corridors
const FLAGSHIP_SITES: FlagshipSite[] = [
  {
    recordId: 'WASA-LHR-2026-CGWC',
    label: 'WASA Circular Garden Walled City Conduit',
    lat: 31.5821,
    lon: 74.3162,
    kind: 'tender',
  },
  {
    recordId: 'ADP-015319202354174',
    label: 'Lady Willingdon Hospital Reconstruction',
    lat: 31.5866,
    lon: 74.3077,
    kind: 'scheme',
  },
  {
    recordId: 'ADP-015319202602090',
    label: 'Mayo Hospital OPD Revamping',
    lat: 31.5715,
    lon: 74.3136,
    kind: 'scheme',
  },
  {
    recordId: 'ADP-010298202105532',
    label: 'GC University New Girls Hostel',
    lat: 31.5736,
    lon: 74.3078,
    kind: 'scheme',
  },
  {
    recordId: 'ADP-011898201604593',
    label: 'Haji Camp–Laxmi Storm Water Drain',
    lat: 31.5646,
    lon: 74.3248,
    kind: 'scheme',
  },
  {
    recordId: 'PSCA/06/18th September/26-27',
    label: 'PSCA Qurban Lines Procurement Hub',
    lat: 31.5449,
    lon: 74.3315,
    kind: 'tender',
  },
  {
    recordId: 'LDA-UD-2026-FER1',
    label: 'Ferozepur Road Rehabilitation (Sec 1)',
    lat: 31.4835,
    lon: 74.3422,
    kind: 'tender',
  },
  {
    recordId: 'LDA-UD-2026-FER2',
    label: 'Ferozepur Road Rehabilitation (Sec 2)',
    lat: 31.4251,
    lon: 74.3542,
    kind: 'tender',
  },
  {
    recordId: 'LDA-UD-2026-ROHI',
    label: 'Rohi Nullah Drain Integrated Development',
    lat: 31.3842,
    lon: 74.3645,
    kind: 'tender',
  },
  {
    recordId: 'LDA-UD-2026-BKD',
    label: 'Butcher Khana Distributary Bridge',
    lat: 31.3765,
    lon: 74.3455,
    kind: 'tender',
  },
  {
    recordId: 'ADP-015319202307507',
    label: 'Nawaz Sharif Cancer Institute (Pine Ave)',
    lat: 31.3908,
    lon: 74.2421,
    kind: 'scheme',
  },
  {
    recordId: 'ADP-011419202606000',
    label: 'Lahore Ring Road Southern Loop-4 (SL-4)',
    lat: 31.3495,
    lon: 74.2125,
    kind: 'scheme',
  },
  {
    recordId: 'LWMC-2026-WEIGHBRIDGE',
    label: 'LWMC Lakhodair Landfill Weighbridges',
    lat: 31.6085,
    lon: 74.4148,
    kind: 'tender',
  },
];

const CORRIDOR_PATHS: Array<{
  name: string;
  color: string;
  coords: Array<[number, number]>;
}> = [
  {
    name: 'Ferozepur Road Corridor (LDA Sec 1 & 2)',
    color: '#78350F',
    coords: [
      [31.541, 74.321],
      [31.4835, 74.3422],
      [31.4251, 74.3542],
      [31.374, 74.365],
    ],
  },
  {
    name: 'Rohi Nullah / Southern Drainage Corridor',
    color: '#1E3A8A',
    coords: [
      [31.412, 74.374],
      [31.3842, 74.3645],
      [31.3765, 74.3455],
      [31.366, 74.285],
    ],
  },
  {
    name: 'Circular Road / Walled City Conduit',
    color: '#B45309',
    coords: [
      [31.589, 74.312],
      [31.585, 74.323],
      [31.576, 74.323],
      [31.576, 74.309],
      [31.589, 74.312],
    ],
  },
];

const QUICK_CORRIDORS = [
  { label: 'Circular Rd / Walled City', query: 'Circular' },
  { label: 'Ferozepur Road', query: 'Ferozepur' },
  { label: 'Rohi Nullah / Gajjumatta', query: 'Rohi Nullah' },
  { label: 'Qurban Lines / Jail Rd', query: 'Qurban Lines' },
  { label: 'Lakhodair / Shalimar', query: 'Lakhodair' },
  { label: 'Raiwind / Cancer Inst.', query: 'Raiwind' },
];

const LIST_TEHSILS = [...BOUNDARY_TEHSIL_NAMES, 'Lahore District-Wide'] as const;

function featureTehsilName(feature?: GeoJSON.Feature | null): string {
  const props = feature?.properties as
    | { tehsil?: string; tehsil_code?: string }
    | undefined;
  if (props?.tehsil) return props.tehsil;
  return 'Lahore District-Wide';
}

export function LahoreTehsilMap({
  records,
  allRecordsById,
  selectedTehsil,
  onSelectTehsil,
  onSelectCorridor,
  onSelectRecord,
  onJumpToLedger,
  lang,
}: LahoreTehsilMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [hoveredTehsil, setHoveredTehsil] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [basemapMode, setBasemapMode] = useState<BasemapMode>('streets');

  const statsByTehsil = useMemo(() => {
    const map = new Map<string, TehsilStats>();
    for (const rec of records) {
      const key = resolveTehsilName(rec.tehsil);
      const entry = map.get(key) ?? {
        count: 0,
        totalPkr: 0,
        tenders: 0,
        schemes: 0,
      };
      entry.count += 1;
      entry.totalPkr += rec.amount_pkr;
      if (rec.type === 'tender') entry.tenders += 1;
      else entry.schemes += 1;
      map.set(key, entry);
    }
    return map;
  }, [records]);

  const maxTehsilPkr = useMemo(() => {
    let max = 1;
    for (const tid of BOUNDARY_TEHSIL_NAMES) {
      const s = statsByTehsil.get(tid);
      if (s && s.count > 0 && s.totalPkr > max) max = s.totalPkr;
    }
    return max;
  }, [statsByTehsil]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [31.495, 74.33],
      zoom: 11,
      minZoom: 10,
      maxZoom: 15,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    // Keyless Esri light-gray basemap (no API key). CARTO Positron now
    // watermarks "API KEY REQUIRED" without a key; do not use it here.
    const tiles = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          'Tiles &copy; Esri &mdash; Esri, TomTom, FAO, NOAA, USGS &amp; OpenStreetMap contributors',
        maxZoom: 16,
      },
    ).addTo(map);
    tileLayerRef.current = tiles;

    const corridorsGroup = L.layerGroup().addTo(map);
    for (const corridor of CORRIDOR_PATHS) {
      L.polyline(corridor.coords, {
        color: corridor.color,
        weight: 3,
        opacity: 0.78,
        dashArray: '6 4',
      })
        .bindTooltip(corridor.name, { sticky: true })
        .addTo(corridorsGroup);
    }

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      geoLayerRef.current = null;
      markersLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Streets vs boundaries-only basemap
  useEffect(() => {
    const map = mapInstanceRef.current;
    const tiles = tileLayerRef.current;
    if (!map || !tiles) return;

    if (basemapMode === 'streets') {
      if (!map.hasLayer(tiles)) tiles.addTo(map);
      map.getContainer().style.background = '';
    } else {
      if (map.hasLayer(tiles)) map.removeLayer(tiles);
      map.getContainer().style.background = '#F7F5F0';
    }
  }, [basemapMode]);

  // Choropleth + pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
      geoLayerRef.current = null;
    }

    const getFill = (tehsilName: string, isSelected: boolean) => {
      if (isSelected) return '#14532D';
      const stats = statsByTehsil.get(tehsilName);
      if (!stats || stats.count === 0) return '#E7E4DD';
      const ratio = stats.totalPkr / maxTehsilPkr;
      if (ratio > 0.65) return '#276749';
      if (ratio > 0.3) return '#4D8B68';
      if (ratio > 0.1) return '#8AB59B';
      return '#C7DDD0';
    };

    const geoLayer = L.geoJSON(lahoreGeo as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const tid = featureTehsilName(feature as GeoJSON.Feature);
        const isSel = selectedTehsil === tid;
        const stats = statsByTehsil.get(tid);
        const noData = !stats || stats.count === 0;
        return {
          color: isSel ? '#1C1917' : noData ? '#A8A29E' : '#334155',
          weight: isSel ? 2.5 : 1.25,
          opacity: isSel ? 0.95 : 0.65,
          fillColor: getFill(tid, isSel),
          fillOpacity: isSel ? 0.48 : noData ? 0.35 : 0.32,
          dashArray: noData && !isSel ? '4 3' : undefined,
        };
      },
      onEachFeature: (feature, layer) => {
        const tid = featureTehsilName(feature);
        const code = tehsilCodeFromName(tid);
        const stats = statsByTehsil.get(tid);
        const noData = !stats || stats.count === 0;
        const valueLine = noData
          ? lang === 'ur'
            ? 'ڈیٹا دستیاب نہیں (صفر نہیں)'
            : 'No data (not zero)'
          : `<span style="font-family:IBM Plex Mono,monospace;font-size:11px;">${stats.count} records · ${formatPkrCompact(stats.totalPkr)}</span>`;

        layer.bindTooltip(
          `<div style="font-family:Public Sans,sans-serif;font-size:12px;">
            <strong>${tid} Tehsil</strong>
            <span style="color:#78716C;font-size:10px;"> · ${code}</span><br/>
            ${valueLine}
          </div>`,
          { sticky: true },
        );
        layer.on({
          mouseover: () => {
            setHoveredTehsil(tid);
            if (layer instanceof L.Path) {
              layer.setStyle({ fillOpacity: 0.5, weight: 2.2 });
            }
          },
          mouseout: () => {
            setHoveredTehsil(null);
            geoLayer.resetStyle(layer);
          },
          click: () => {
            onSelectTehsil(selectedTehsil === tid ? 'All' : tid);
          },
        });
      },
    }).addTo(map);

    geoLayerRef.current = geoLayer;

    if (selectedTehsil === 'All') {
      const bounds = geoLayer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [12, 12] });
      }
    } else {
      geoLayer.eachLayer((lyr) => {
        const feat = (lyr as L.GeoJSON & { feature?: GeoJSON.Feature }).feature;
        if (featureTehsilName(feat) === selectedTehsil && 'getBounds' in lyr) {
          const b = (lyr as L.Polygon).getBounds();
          if (b.isValid()) map.fitBounds(b, { padding: [24, 24], maxZoom: 13 });
        }
      });
    }

    const markersGroup = markersLayerRef.current;
    if (markersGroup) {
      markersGroup.clearLayers();
      for (const site of FLAGSHIP_SITES) {
        const rec = allRecordsById.get(site.recordId);
        if (!rec) continue;
        if (
          selectedTehsil !== 'All' &&
          resolveTehsilName(rec.tehsil) !== selectedTehsil
        ) {
          continue;
        }

        const val = rec.total_cost_pkr || rec.amount_pkr || 0;
        const radius =
          val >= 10_000_000_000
            ? 9
            : val >= 1_000_000_000
              ? 7
              : 5.5;
        const color = site.kind === 'tender' ? '#1E3A8A' : '#14532D';

        const marker = L.circleMarker([site.lat, site.lon], {
          radius,
          color: '#FFFFFF',
          weight: 1.75,
          fillColor: color,
          fillOpacity: 0.92,
        });

        marker.bindTooltip(
          `<div style="font-family:Public Sans,sans-serif;font-size:11px;max-width:230px;">
            <strong>${site.label}</strong><br/>
            <span style="font-family:IBM Plex Mono,monospace;">${formatPkrCompact(rec.amount_pkr)} · ${rec.status}</span><br/>
            <span style="color:#14532D;">Click pin for full record</span>
          </div>`,
        );

        marker.on('click', () => {
          onSelectRecord(rec);
        });

        marker.addTo(markersGroup);
      }
    }
  }, [
    statsByTehsil,
    maxTehsilPkr,
    selectedTehsil,
    allRecordsById,
    onSelectTehsil,
    onSelectRecord,
    lang,
  ]);

  const handleResetView = () => {
    onSelectTehsil('All');
    const map = mapInstanceRef.current;
    const geo = geoLayerRef.current;
    if (map && geo) {
      const b = geo.getBounds();
      if (b.isValid()) map.fitBounds(b, { padding: [12, 12] });
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const districtWideStats = statsByTehsil.get('Lahore District-Wide') ?? {
    count: 0,
    totalPkr: 0,
    tenders: 0,
    schemes: 0,
  };

  const activeFocusId =
    hoveredTehsil ?? (selectedTehsil !== 'All' ? selectedTehsil : null);
  const activeStats = activeFocusId ? statsByTehsil.get(activeFocusId) : null;
  const activeHasData = Boolean(activeStats && activeStats.count > 0);

  const indicator = CHOROPLETH_INDICATOR;

  return (
    <section
      id="area-map"
      aria-labelledby="area-map-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="area-map-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {UI_COPY[lang].mapHeading}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {lang === 'ur'
              ? 'تحصیل کلک کریں، بغیر API کی'
              : 'Click a tehsil to filter · no map API key'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label={lang === 'ur' ? 'بیس میپ موڈ' : 'Basemap mode'}
            className="inline-flex items-center gap-0.5 rounded-md bg-[#EDEAE3] p-1"
          >
            {(
              [
                {
                  id: 'streets' as const,
                  label: lang === 'ur' ? 'سڑکیں' : 'Streets',
                },
                {
                  id: 'boundaries' as const,
                  label: lang === 'ur' ? 'حدود' : 'Boundaries',
                },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setBasemapMode(mode.id)}
                aria-pressed={basemapMode === mode.id}
                className={`min-h-[30px] rounded px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  basemapMode === mode.id
                    ? 'bg-white text-[#1C1917]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{lang === 'ur' ? 'ری سیٹ' : 'Reset'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="h-3 w-3" aria-hidden="true" />
                <span>{lang === 'ur' ? 'کاپی' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Link2 className="h-3 w-3" aria-hidden="true" />
                <span>{lang === 'ur' ? 'لنک' : 'Link'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <details className="group text-[11px] text-[#78716C]">
        <summary className="cursor-pointer list-none font-medium text-[#57534E] hover:text-[#1C1917] [&::-webkit-details-marker]:hidden">
          <span className="underline-offset-2 group-open:underline">
            {lang === 'ur' ? 'اشاریہ اور ماخذ' : 'Indicator & sources'}
          </span>
        </summary>
        <div className="mt-2 space-y-1 leading-relaxed">
          <p className="text-[#44403C]">
            {lang === 'ur' ? indicator.nameUr : indicator.nameEn}
            <span className="mx-1 text-[#A8A29E]">·</span>
            <span dir="ltr" className="font-mono">
              {indicator.unit}
            </span>
          </p>
          <p>{lang === 'ur' ? indicator.yearCoverageUr : indicator.yearCoverageEn}</p>
          <p>{lang === 'ur' ? indicator.sourceUr : indicator.sourceEn}</p>
        </div>
      </details>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div
            ref={mapContainerRef}
            className="h-[360px] w-full overflow-hidden rounded-md border border-[#E8E4DC]"
            aria-label="Interactive map of Lahore tehsils and flagged projects"
          />

          {/* Choropleth legend */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-[11px] text-[#57534E]">
            <span className="font-medium text-[#44403C]">
              {lang === 'ur' ? 'رنگ پیمانہ:' : 'Legend:'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-4 border border-dashed border-[#A8A29E] bg-[#E7E4DD]"
                aria-hidden="true"
              />
              {lang === 'ur' ? 'ڈیٹا نہیں' : 'No data'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-3 bg-[#C7DDD0]" />
              <span className="inline-block h-2.5 w-3 bg-[#8AB59B]" />
              <span className="inline-block h-2.5 w-3 bg-[#4D8B68]" />
              <span className="inline-block h-2.5 w-3 bg-[#276749]" />
              <span className="ms-1">
                {lang === 'ur' ? 'کم → زیادہ PKR' : 'Lower → higher PKR'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#14532D]" />
              ADP
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />
              Tender
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#57534E]">
            {activeFocusId ? (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="font-mono font-medium text-[#14532D] tabular-nums"
                >
                  {activeFocusId}
                  <span className="text-[#A8A29E]">
                    {' '}
                    ({tehsilCodeFromName(activeFocusId)})
                  </span>
                  {': '}
                  {activeHasData && activeStats
                    ? `${activeStats.count} records · ${formatPkrCompact(activeStats.totalPkr)}`
                    : lang === 'ur'
                      ? 'ڈیٹا دستیاب نہیں'
                      : 'No data'}
                </span>
                {selectedTehsil !== 'All' && onJumpToLedger && (
                  <button
                    type="button"
                    onClick={onJumpToLedger}
                    className="font-medium text-[#14532D] underline underline-offset-2 hover:text-[#114224] cursor-pointer"
                  >
                    {lang === 'ur' ? 'ریکارڈز دیکھیں ↓' : 'View rows ↓'}
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[#78716C]">
                {lang === 'ur'
                  ? 'تفصیل کے لیے نقشے پر پن یا تحصیل کلک کریں'
                  : 'Click a tehsil polygon to filter or a pin to inspect'}
              </span>
            )}
            {basemapMode === 'streets' && (
              <span className="text-[#A8A29E]">
                Basemap © Esri · Boundaries © OpenStreetMap (ODbL)
              </span>
            )}
            {basemapMode === 'boundaries' && (
              <span className="text-[#A8A29E]">
                Boundaries © OpenStreetMap contributors (ODbL)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917]">
              {lang === 'ur'
                ? 'میرے علاقے میں کیا ہو رہا ہے؟ (تحصیل وار خلاصہ)'
                : "What's in My Area? Tehsil Breakdown"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
              {lang === 'ur'
                ? 'صرف وہ منصوبے مخصوص تحصیل سے جوڑے گئے ہیں جن کے سرکاری نام میں علاقہ واضح درج ہے۔ باقی تمام ضلع بھر کے ریکارڈ میں شامل ہیں۔ خالی = ڈیٹا نہیں۔'
                : 'Locality-tagged rows match named roads, hospitals, or towns in official filings. Untagged “Lahore” rows stay District-Wide. Empty tehsils show No data, not zero.'}
            </p>

            <div className="mt-3 divide-y divide-[#F1EFEA] rounded-md border border-[#E5E2DC]">
              {LIST_TEHSILS.map((tehsilKey) => {
                const s = statsByTehsil.get(tehsilKey);
                const hasData = Boolean(s && s.count > 0);
                const isSel = selectedTehsil === tehsilKey;
                const label = UI_COPY[lang].tehsils[tehsilKey] ?? tehsilKey;
                const code = tehsilCodeFromName(tehsilKey);

                return (
                  <button
                    key={tehsilKey}
                    type="button"
                    onClick={() => onSelectTehsil(isSel ? 'All' : tehsilKey)}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#14532D]/[0.06] font-semibold text-[#14532D]'
                        : 'bg-white text-[#1C1917] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      {label}
                      <span className="ms-1.5 font-mono text-[10px] font-normal text-[#A8A29E]">
                        {code}
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[#57534E] whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {hasData && s
                        ? `${s.count} · ${formatPkrCompact(s.totalPkr)}`
                        : lang === 'ur'
                          ? 'ڈیٹا نہیں'
                          : 'No data'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="no-print border-t border-[#F1EFEA] pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
              <MapPin className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
              <span>
                {lang === 'ur'
                  ? 'اہم شاہراہیں اور کوریڈورز:'
                  : 'Quick corridor lookup:'}
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CORRIDORS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => onSelectCorridor(c.query)}
                  className="rounded border border-[#D6D3CD] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#1C1917] transition-colors hover:border-[#14532D] hover:text-[#14532D] cursor-pointer"
                >
                  {c.label}
                </button>
              ))}
            </div>
            {districtWideStats.count > 0 && (
              <p className="mt-2.5 text-[11px] text-[#78716C]">
                {lang === 'ur'
                  ? `${districtWideStats.count} ضلعی اسکیموں میں علاقہ صرف "Lahore" درج ہے۔`
                  : `${districtWideStats.count} ADP entries list "Lahore" without a sub-locality name.`}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

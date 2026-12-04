import type { MrtLineCode, SingaporeRegion } from "../types";

export interface PlanningAreaInfo {
  name: string;
  region: SingaporeRegion;
  lat: number;
  lng: number;
  adjacent: string[];
  defaultMrt: string;
}

export interface MrtStationInfo {
  name: string;
  planningArea: string;
  lines: MrtLineCode[];
  /** Approximate station index along each line for realistic stop-distance scoring */
  lineStops: Partial<Record<MrtLineCode, number>>;
}

export const MRT_LINE_COLORS: Record<
  MrtLineCode,
  { name: string; bg: string; text: string }
> = {
  NSL: { name: "North-South Line", bg: "bg-red-600", text: "text-white" },
  EWL: { name: "East-West Line", bg: "bg-emerald-600", text: "text-white" },
  NEL: { name: "North-East Line", bg: "bg-purple-600", text: "text-white" },
  CCL: { name: "Circle Line", bg: "bg-amber-500", text: "text-slate-950" },
  DTL: { name: "Downtown Line", bg: "bg-blue-600", text: "text-white" },
  TEL: { name: "Thomson-East Coast", bg: "bg-amber-800", text: "text-white" },
};

export const PLANNING_AREAS: PlanningAreaInfo[] = [
  {
    name: "Tampines",
    region: "East",
    lat: 1.3526,
    lng: 103.9452,
    adjacent: ["Bedok", "Pasir Ris", "Hougang"],
    defaultMrt: "Tampines",
  },
  {
    name: "Bedok",
    region: "East",
    lat: 1.3236,
    lng: 103.9273,
    adjacent: ["Tampines", "Marine Parade", "Geylang", "Pasir Ris"],
    defaultMrt: "Bedok",
  },
  {
    name: "Pasir Ris",
    region: "East",
    lat: 1.3721,
    lng: 103.9474,
    adjacent: ["Tampines", "Punggol", "Sengkang", "Bedok"],
    defaultMrt: "Pasir Ris",
  },
  {
    name: "Marine Parade",
    region: "Central",
    lat: 1.302,
    lng: 103.9072,
    adjacent: ["Bedok", "Geylang", "Kallang"],
    defaultMrt: "Marine Parade",
  },
  {
    name: "Geylang",
    region: "Central",
    lat: 1.3182,
    lng: 103.8871,
    adjacent: ["Bedok", "Marine Parade", "Kallang", "Toa Payoh", "Serangoon"],
    defaultMrt: "Paya Lebar",
  },
  {
    name: "Kallang",
    region: "Central",
    lat: 1.3114,
    lng: 103.866,
    adjacent: ["Geylang", "Toa Payoh", "Queenstown", "Bukit Merah", "Marine Parade"],
    defaultMrt: "Lavender",
  },
  {
    name: "Toa Payoh",
    region: "Central",
    lat: 1.3343,
    lng: 103.8563,
    adjacent: ["Bishan", "Kallang", "Geylang", "Serangoon", "Ang Mo Kio"],
    defaultMrt: "Toa Payoh",
  },
  {
    name: "Bishan",
    region: "Central",
    lat: 1.3526,
    lng: 103.8352,
    adjacent: ["Toa Payoh", "Ang Mo Kio", "Serangoon", "Bukit Timah"],
    defaultMrt: "Bishan",
  },
  {
    name: "Ang Mo Kio",
    region: "North-East",
    lat: 1.3691,
    lng: 103.8454,
    adjacent: ["Bishan", "Yishun", "Serangoon", "Sengkang", "Toa Payoh"],
    defaultMrt: "Ang Mo Kio",
  },
  {
    name: "Yishun",
    region: "North",
    lat: 1.4304,
    lng: 103.8354,
    adjacent: ["Ang Mo Kio", "Woodlands", "Sembawang", "Sengkang"],
    defaultMrt: "Yishun",
  },
  {
    name: "Sembawang",
    region: "North",
    lat: 1.4491,
    lng: 103.8185,
    adjacent: ["Yishun", "Woodlands"],
    defaultMrt: "Sembawang",
  },
  {
    name: "Woodlands",
    region: "North",
    lat: 1.4382,
    lng: 103.789,
    adjacent: ["Sembawang", "Yishun", "Choa Chu Kang"],
    defaultMrt: "Woodlands",
  },
  {
    name: "Punggol",
    region: "North-East",
    lat: 1.4041,
    lng: 103.9025,
    adjacent: ["Sengkang", "Pasir Ris"],
    defaultMrt: "Punggol",
  },
  {
    name: "Sengkang",
    region: "North-East",
    lat: 1.3868,
    lng: 103.8914,
    adjacent: ["Punggol", "Hougang", "Ang Mo Kio", "Yishun", "Pasir Ris"],
    defaultMrt: "Sengkang",
  },
  {
    name: "Hougang",
    region: "North-East",
    lat: 1.3612,
    lng: 103.8863,
    adjacent: ["Sengkang", "Serangoon", "Tampines", "Geylang"],
    defaultMrt: "Hougang",
  },
  {
    name: "Serangoon",
    region: "North-East",
    lat: 1.3554,
    lng: 103.8679,
    adjacent: ["Hougang", "Ang Mo Kio", "Bishan", "Toa Payoh", "Geylang"],
    defaultMrt: "Serangoon",
  },
  {
    name: "Queenstown",
    region: "Central",
    lat: 1.2942,
    lng: 103.7861,
    adjacent: ["Bukit Merah", "Clementi", "Bukit Timah", "Kallang"],
    defaultMrt: "Queenstown",
  },
  {
    name: "Bukit Merah",
    region: "Central",
    lat: 1.2819,
    lng: 103.8239,
    adjacent: ["Queenstown", "Kallang"],
    defaultMrt: "Tiong Bahru",
  },
  {
    name: "Bukit Timah",
    region: "Central",
    lat: 1.3294,
    lng: 103.8021,
    adjacent: ["Bishan", "Queenstown", "Clementi", "Bukit Batok"],
    defaultMrt: "Beauty World",
  },
  {
    name: "Clementi",
    region: "West",
    lat: 1.3162,
    lng: 103.7649,
    adjacent: ["Queenstown", "Bukit Timah", "Jurong East", "Bukit Batok"],
    defaultMrt: "Clementi",
  },
  {
    name: "Jurong East",
    region: "West",
    lat: 1.3329,
    lng: 103.7436,
    adjacent: ["Clementi", "Bukit Batok", "Jurong West"],
    defaultMrt: "Jurong East",
  },
  {
    name: "Jurong West",
    region: "West",
    lat: 1.3404,
    lng: 103.709,
    adjacent: ["Jurong East", "Choa Chu Kang"],
    defaultMrt: "Boon Lay",
  },
  {
    name: "Bukit Batok",
    region: "West",
    lat: 1.359,
    lng: 103.7637,
    adjacent: ["Jurong East", "Clementi", "Bukit Timah", "Choa Chu Kang"],
    defaultMrt: "Bukit Batok",
  },
  {
    name: "Choa Chu Kang",
    region: "West",
    lat: 1.384,
    lng: 103.747,
    adjacent: ["Bukit Batok", "Woodlands", "Jurong West"],
    defaultMrt: "Choa Chu Kang",
  },
];

export const MRT_STATIONS: MrtStationInfo[] = [
  { name: "Pasir Ris", planningArea: "Pasir Ris", lines: ["EWL"], lineStops: { EWL: 1 } },
  { name: "Tampines", planningArea: "Tampines", lines: ["EWL", "DTL"], lineStops: { EWL: 2, DTL: 32 } },
  { name: "Simei", planningArea: "Tampines", lines: ["EWL"], lineStops: { EWL: 3 } },
  { name: "Tanah Merah", planningArea: "Bedok", lines: ["EWL"], lineStops: { EWL: 4 } },
  { name: "Bedok", planningArea: "Bedok", lines: ["EWL"], lineStops: { EWL: 5 } },
  { name: "Bedok North", planningArea: "Bedok", lines: ["DTL"], lineStops: { DTL: 29 } },
  { name: "Marine Parade", planningArea: "Marine Parade", lines: ["TEL"], lineStops: { TEL: 26 } },
  { name: "Paya Lebar", planningArea: "Geylang", lines: ["EWL", "CCL"], lineStops: { EWL: 8, CCL: 9 } },
  { name: "Aljunied", planningArea: "Geylang", lines: ["EWL"], lineStops: { EWL: 9 } },
  { name: "Lavender", planningArea: "Kallang", lines: ["EWL"], lineStops: { EWL: 11 } },
  { name: "Boon Keng", planningArea: "Kallang", lines: ["NEL"], lineStops: { NEL: 9 } },
  { name: "Bugis", planningArea: "Kallang", lines: ["EWL", "DTL"], lineStops: { EWL: 12, DTL: 14 } },
  { name: "Toa Payoh", planningArea: "Toa Payoh", lines: ["NSL"], lineStops: { NSL: 19 } },
  { name: "Braddell", planningArea: "Toa Payoh", lines: ["NSL"], lineStops: { NSL: 18 } },
  { name: "Bishan", planningArea: "Bishan", lines: ["NSL", "CCL"], lineStops: { NSL: 17, CCL: 15 } },
  { name: "Ang Mo Kio", planningArea: "Ang Mo Kio", lines: ["NSL"], lineStops: { NSL: 16 } },
  { name: "Yio Chu Kang", planningArea: "Ang Mo Kio", lines: ["NSL"], lineStops: { NSL: 15 } },
  { name: "Yishun", planningArea: "Yishun", lines: ["NSL"], lineStops: { NSL: 13 } },
  { name: "Khatib", planningArea: "Yishun", lines: ["NSL"], lineStops: { NSL: 14 } },
  { name: "Sembawang", planningArea: "Sembawang", lines: ["NSL"], lineStops: { NSL: 11 } },
  { name: "Woodlands", planningArea: "Woodlands", lines: ["NSL", "TEL"], lineStops: { NSL: 9, TEL: 2 } },
  { name: "Admiralty", planningArea: "Woodlands", lines: ["NSL"], lineStops: { NSL: 10 } },
  { name: "Punggol", planningArea: "Punggol", lines: ["NEL"], lineStops: { NEL: 17 } },
  { name: "Sengkang", planningArea: "Sengkang", lines: ["NEL"], lineStops: { NEL: 16 } },
  { name: "Buangkok", planningArea: "Sengkang", lines: ["NEL"], lineStops: { NEL: 15 } },
  { name: "Hougang", planningArea: "Hougang", lines: ["NEL"], lineStops: { NEL: 14 } },
  { name: "Kovan", planningArea: "Hougang", lines: ["NEL"], lineStops: { NEL: 13 } },
  { name: "Serangoon", planningArea: "Serangoon", lines: ["NEL", "CCL"], lineStops: { NEL: 12, CCL: 13 } },
  { name: "Tiong Bahru", planningArea: "Bukit Merah", lines: ["EWL"], lineStops: { EWL: 17 } },
  { name: "Redhill", planningArea: "Bukit Merah", lines: ["EWL"], lineStops: { EWL: 18 } },
  { name: "Outram Park", planningArea: "Bukit Merah", lines: ["EWL", "NEL", "TEL"], lineStops: { EWL: 16, NEL: 3, TEL: 17 } },
  { name: "Queenstown", planningArea: "Queenstown", lines: ["EWL"], lineStops: { EWL: 19 } },
  { name: "Buona Vista", planningArea: "Queenstown", lines: ["EWL", "CCL"], lineStops: { EWL: 21, CCL: 22 } },
  { name: "Beauty World", planningArea: "Bukit Timah", lines: ["DTL"], lineStops: { DTL: 5 } },
  { name: "Clementi", planningArea: "Clementi", lines: ["EWL"], lineStops: { EWL: 23 } },
  { name: "Jurong East", planningArea: "Jurong East", lines: ["EWL", "NSL"], lineStops: { EWL: 24, NSL: 1 } },
  { name: "Lakeside", planningArea: "Jurong West", lines: ["EWL"], lineStops: { EWL: 26 } },
  { name: "Boon Lay", planningArea: "Jurong West", lines: ["EWL"], lineStops: { EWL: 27 } },
  { name: "Bukit Batok", planningArea: "Bukit Batok", lines: ["NSL"], lineStops: { NSL: 2 } },
  { name: "Choa Chu Kang", planningArea: "Choa Chu Kang", lines: ["NSL"], lineStops: { NSL: 4 } },
];

const AREA_MAP = new Map(PLANNING_AREAS.map((a) => [a.name.toLowerCase(), a]));
const MRT_MAP = new Map(MRT_STATIONS.map((m) => [m.name.toLowerCase(), m]));

/**
 * Maps the first 2 digits of a 6-digit Singapore postal code to Planning Area & suggested MRT.
 */
const POSTAL_SECTOR_MAP: Record<string, { planningArea: string; nearestMrt: string }> = {
  "08": { planningArea: "Bukit Merah", nearestMrt: "Outram Park" },
  "09": { planningArea: "Bukit Merah", nearestMrt: "Tiong Bahru" },
  "10": { planningArea: "Bukit Merah", nearestMrt: "Redhill" },
  "12": { planningArea: "Clementi", nearestMrt: "Clementi" },
  "13": { planningArea: "Queenstown", nearestMrt: "Buona Vista" },
  "14": { planningArea: "Queenstown", nearestMrt: "Queenstown" },
  "15": { planningArea: "Bukit Merah", nearestMrt: "Tiong Bahru" },
  "16": { planningArea: "Bukit Merah", nearestMrt: "Tiong Bahru" },
  "19": { planningArea: "Kallang", nearestMrt: "Lavender" },
  "20": { planningArea: "Kallang", nearestMrt: "Boon Keng" },
  "21": { planningArea: "Kallang", nearestMrt: "Boon Keng" },
  "26": { planningArea: "Bukit Timah", nearestMrt: "Beauty World" },
  "27": { planningArea: "Queenstown", nearestMrt: "Buona Vista" },
  "31": { planningArea: "Toa Payoh", nearestMrt: "Toa Payoh" },
  "32": { planningArea: "Toa Payoh", nearestMrt: "Toa Payoh" },
  "33": { planningArea: "Kallang", nearestMrt: "Boon Keng" },
  "34": { planningArea: "Toa Payoh", nearestMrt: "Braddell" },
  "35": { planningArea: "Toa Payoh", nearestMrt: "Toa Payoh" },
  "36": { planningArea: "Geylang", nearestMrt: "Paya Lebar" },
  "38": { planningArea: "Geylang", nearestMrt: "Aljunied" },
  "39": { planningArea: "Geylang", nearestMrt: "Aljunied" },
  "40": { planningArea: "Geylang", nearestMrt: "Paya Lebar" },
  "41": { planningArea: "Bedok", nearestMrt: "Bedok" },
  "42": { planningArea: "Marine Parade", nearestMrt: "Marine Parade" },
  "43": { planningArea: "Marine Parade", nearestMrt: "Marine Parade" },
  "44": { planningArea: "Marine Parade", nearestMrt: "Marine Parade" },
  "46": { planningArea: "Bedok", nearestMrt: "Bedok" },
  "47": { planningArea: "Bedok", nearestMrt: "Tanah Merah" },
  "48": { planningArea: "Bedok", nearestMrt: "Tanah Merah" },
  "51": { planningArea: "Pasir Ris", nearestMrt: "Pasir Ris" },
  "52": { planningArea: "Tampines", nearestMrt: "Tampines" },
  "53": { planningArea: "Hougang", nearestMrt: "Hougang" },
  "54": { planningArea: "Sengkang", nearestMrt: "Sengkang" },
  "55": { planningArea: "Serangoon", nearestMrt: "Serangoon" },
  "56": { planningArea: "Ang Mo Kio", nearestMrt: "Ang Mo Kio" },
  "57": { planningArea: "Bishan", nearestMrt: "Bishan" },
  "58": { planningArea: "Bukit Timah", nearestMrt: "Beauty World" },
  "59": { planningArea: "Bukit Timah", nearestMrt: "Beauty World" },
  "60": { planningArea: "Jurong East", nearestMrt: "Jurong East" },
  "61": { planningArea: "Jurong West", nearestMrt: "Lakeside" },
  "64": { planningArea: "Jurong West", nearestMrt: "Boon Lay" },
  "65": { planningArea: "Bukit Batok", nearestMrt: "Bukit Batok" },
  "68": { planningArea: "Choa Chu Kang", nearestMrt: "Choa Chu Kang" },
  "73": { planningArea: "Woodlands", nearestMrt: "Woodlands" },
  "75": { planningArea: "Sembawang", nearestMrt: "Sembawang" },
  "76": { planningArea: "Yishun", nearestMrt: "Yishun" },
  "79": { planningArea: "Sengkang", nearestMrt: "Sengkang" },
  "80": { planningArea: "Ang Mo Kio", nearestMrt: "Yio Chu Kang" },
  "82": { planningArea: "Punggol", nearestMrt: "Punggol" },
};

export function lookupSingaporePostal(postalCode: string): {
  planningArea: string;
  nearestMrt: string;
} | null {
  const cleaned = postalCode.replace(/\D/g, "");
  if (cleaned.length < 2) return null;
  const sector = cleaned.slice(0, 2);
  return POSTAL_SECTOR_MAP[sector] ?? null;
}

export function getPlanningArea(name: string): PlanningAreaInfo | undefined {
  return AREA_MAP.get(name.trim().toLowerCase());
}

export function getMrtStation(name: string): MrtStationInfo | undefined {
  return MRT_MAP.get(name.trim().toLowerCase());
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface ProximityAnalysis {
  distanceKm: number;
  sameArea: boolean;
  adjacentArea: boolean;
  sameRegion: boolean;
  sameMrt: boolean;
  sharedLine: MrtLineCode | null;
  mrtStopsApart: number | null;
  mrtSummary: string;
}

/**
 * Evaluates Singapore proximity using planning-area mock distance matrix
 * and MRT line connectivity / stop counts.
 */
export function analyzeSingaporeProximity(
  fromArea: string,
  fromMrt: string,
  toArea: string,
  toMrt: string
): ProximityAnalysis {
  const areaA = getPlanningArea(fromArea);
  const areaB = getPlanningArea(toArea);
  const mrtA = getMrtStation(fromMrt);
  const mrtB = getMrtStation(toMrt);

  const sameArea = Boolean(fromArea && toArea && fromArea.toLowerCase() === toArea.toLowerCase());
  const sameMrt = Boolean(fromMrt && toMrt && fromMrt.toLowerCase() === toMrt.toLowerCase());

  const adjacentArea = Boolean(
    areaA && areaB && areaA.adjacent.some((n) => n.toLowerCase() === areaB.name.toLowerCase())
  );
  const sameRegion = Boolean(areaA && areaB && areaA.region === areaB.region);

  let distanceKm = 12.0;
  if (sameMrt) {
    distanceKm = 0.5;
  } else if (sameArea) {
    distanceKm = 1.2;
  } else if (areaA && areaB) {
    const raw = haversineKm(areaA.lat, areaA.lng, areaB.lat, areaB.lng);
    // Apply slight road/MRT routing factor for realistic Singapore travel km
    distanceKm = Math.round(Math.max(1.4, raw * 1.15) * 10) / 10;
  }

  let sharedLine: MrtLineCode | null = null;
  let mrtStopsApart: number | null = null;

  if (mrtA && mrtB && !sameMrt) {
    for (const line of mrtA.lines) {
      if (mrtB.lines.includes(line)) {
        const stopA = mrtA.lineStops[line];
        const stopB = mrtB.lineStops[line];
        if (typeof stopA === "number" && typeof stopB === "number") {
          const diff = Math.abs(stopA - stopB);
          if (mrtStopsApart === null || diff < mrtStopsApart) {
            mrtStopsApart = diff;
            sharedLine = line;
          }
        }
      }
    }
  }

  let mrtSummary = `${distanceKm.toFixed(1)} km away`;
  if (sameMrt) {
    mrtSummary = `Same MRT (${mrtB?.name ?? toMrt})`;
  } else if (sharedLine && mrtStopsApart !== null) {
    mrtSummary = `${mrtStopsApart} ${mrtStopsApart === 1 ? "stop" : "stops"} on ${sharedLine}`;
  } else if (sameArea) {
    mrtSummary = `Same area (${toArea})`;
  } else if (adjacentArea) {
    mrtSummary = `Adjacent (${toArea})`;
  } else if (sameRegion && areaB) {
    mrtSummary = `${areaB.region} Region · ~${distanceKm.toFixed(1)} km`;
  } else {
    mrtSummary = `Cross-island · ~${distanceKm.toFixed(1)} km`;
  }

  return {
    distanceKm,
    sameArea,
    adjacentArea,
    sameRegion,
    sameMrt,
    sharedLine,
    mrtStopsApart,
    mrtSummary,
  };
}

import type { TranslationKey } from '../i18n/translations';

const ORS_ENDPOINT = 'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';

// ORS foot-walking base speed is 5.0 km/h (~83.33 m/min)
export const ORS_BASE_SPEED_KMH = 5.0;

export type WalkingPace = 'stroll' | 'slow' | 'normal';

export const PACE_OPTIONS: Record<WalkingPace, { kmh: number; metersPerMin: number }> = {
  stroll: { kmh: 3.0, metersPerMin: 3000 / 60 },
  slow: { kmh: 4.0, metersPerMin: 4000 / 60 },
  normal: { kmh: 5.0, metersPerMin: 5000 / 60 },
};

// Pre-compensate for ~1.25x urban street grid detour vs straight-line polygon perimeter
const DETOUR_FACTOR = 0.8;
const MIN_LOOP_LENGTH = 300;

export interface LngLatPoint {
  lng: number;
  lat: number;
}

export interface RouteSummary {
  distance: number;
  duration: number;
}

export interface RouteGeoJSON {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
    properties: {
      summary: RouteSummary;
    };
  }>;
}

export class OrsError extends Error {
  readonly code: TranslationKey;
  readonly params: Record<string, string | number>;
  readonly isAuthError: boolean;

  constructor(
    code: TranslationKey,
    params: Record<string, string | number> = {},
    isAuthError = false,
  ) {
    super(code);
    this.code = code;
    this.params = params;
    this.isAuthError = isAuthError;
  }
}

async function fetchRoundTripGeoJSON(
  apiKey: string,
  startPoint: LngLatPoint,
  length: number,
  points: number,
  seed: number,
): Promise<RouteGeoJSON> {
  const response = await fetch(ORS_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json, application/geo+json',
      'Content-Type': 'application/json',
      Authorization: apiKey,
    },
    body: JSON.stringify({
      coordinates: [[startPoint.lng, startPoint.lat]],
      options: {
        round_trip: { length, points, seed },
      },
    }),
  });

  if (!response.ok) {
    let errDetail = '';
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
        message?: string;
      };
      errDetail = errJson?.error?.message || errJson?.message || '';
    } catch {
      // Ignore JSON parse failure
    }

    if (response.status === 401 || response.status === 403) {
      throw new OrsError('status.apiUnauthorized', {}, true);
    }
    if (response.status === 429) {
      throw new OrsError('status.apiRateLimit');
    }
    if (errDetail.toLowerCase().includes('routable point')) {
      throw new OrsError('status.apiNoRoutable');
    }
    if (errDetail) {
      throw new OrsError('status.apiFailedWithDetail', { detail: errDetail });
    }
    throw new OrsError('status.apiHttpError', { status: response.status });
  }

  const geojson = (await response.json()) as RouteGeoJSON;
  const feature = geojson?.features?.[0];
  const summary = feature?.properties?.summary;
  const coordinates = feature?.geometry?.coordinates;

  if (!feature || !summary || !coordinates?.length) {
    throw new OrsError('status.apiInvalidData');
  }

  return geojson;
}

export async function generateWalkingLoop(
  apiKey: string,
  startPoint: LngLatPoint,
  minutes: number,
  seed: number,
  pace: WalkingPace = 'normal',
  onAdjusting?: () => void,
): Promise<RouteGeoJSON> {
  const paceConfig = PACE_OPTIONS[pace];
  const durationScale = ORS_BASE_SPEED_KMH / paceConfig.kmh;
  const targetSeconds = minutes * 60;
  const initialLength = Math.max(
    MIN_LOOP_LENGTH,
    Math.round(minutes * paceConfig.metersPerMin * DETOUR_FACTOR),
  );
  const shapingPoints = minutes <= 20 ? 3 : minutes <= 55 ? 4 : 5;

  let geojson = await fetchRoundTripGeoJSON(
    apiKey,
    startPoint,
    initialLength,
    shapingPoints,
    seed,
  );
  const summary = geojson.features[0].properties.summary;
  const adjustedDuration = summary.duration * durationScale;

  // Shrink proportionally once with the same seed if actual road distance overshoots target time
  if (Math.round(adjustedDuration / 60) > minutes && initialLength > MIN_LOOP_LENGTH) {
    const shrinkRatio = (targetSeconds * 0.93) / adjustedDuration;
    const retryLength = Math.max(MIN_LOOP_LENGTH, Math.round(initialLength * shrinkRatio));

    if (retryLength < initialLength) {
      onAdjusting?.();
      try {
        const retryGeoJSON = await fetchRoundTripGeoJSON(
          apiKey,
          startPoint,
          retryLength,
          shapingPoints,
          seed,
        );
        if (retryGeoJSON.features[0].properties.summary.duration < summary.duration) {
          geojson = retryGeoJSON;
        }
      } catch {
        // Keep initial valid route if retry hits rate limit or snapping issue
      }
    }
  }

  return geojson;
}

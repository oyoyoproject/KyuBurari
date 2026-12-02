import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { LngLatPoint, RouteGeoJSON } from '../lib/ors';

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const EMPTY_COLLECTION = {
  type: 'FeatureCollection' as const,
  features: [],
};

interface MapViewProps {
  startPoint: LngLatPoint;
  flyTrigger: number;
  route: RouteGeoJSON | null;
  markerTitle: string;
  onMapClick: (point: LngLatPoint) => void;
  onMarkerDragEnd: (point: LngLatPoint) => void;
}

function createRouteArrowImage(): ImageData {
  const size = 28;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(9, 7);
    ctx.lineTo(19, 14);
    ctx.lineTo(9, 21);
    ctx.stroke();
    return ctx.getImageData(0, 0, size, size);
  }
  return new ImageData(size, size);
}

export function MapView({
  startPoint,
  flyTrigger,
  route,
  markerTitle,
  onMapClick,
  onMarkerDragEnd,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const markerElRef = useRef<HTMLDivElement | null>(null);
  const mapReadyRef = useRef(false);

  const onMapClickRef = useRef(onMapClick);
  const onMarkerDragEndRef = useRef(onMarkerDragEnd);
  onMapClickRef.current = onMapClick;
  onMarkerDragEndRef.current = onMarkerDragEnd;

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: [startPoint.lng, startPoint.lat],
      zoom: 14.2,
      attributionControl: {},
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    const markerEl = document.createElement('div');
    markerEl.className = 'start-marker';
    markerEl.title = markerTitle;
    markerEl.textContent = '🚩';
    markerElRef.current = markerEl;

    const marker = new maplibregl.Marker({
      element: markerEl,
      draggable: true,
    })
      .setLngLat([startPoint.lng, startPoint.lat])
      .addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLngLat();
      onMarkerDragEndRef.current({ lng: pos.lng, lat: pos.lat });
    });

    map.on('click', (e) => {
      onMapClickRef.current({ lng: e.lngLat.lng, lat: e.lngLat.lat });
    });

    map.on('load', () => {
      mapReadyRef.current = true;

      if (!map.hasImage('route-arrow')) {
        map.addImage('route-arrow', createRouteArrowImage());
      }

      map.addSource('walk-route', {
        type: 'geojson',
        data: EMPTY_COLLECTION,
      });

      map.addLayer({
        id: 'walk-route-casing',
        type: 'line',
        source: 'walk-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#064e3b', 'line-width': 9, 'line-opacity': 0.32 },
      });

      map.addLayer({
        id: 'walk-route-line',
        type: 'line',
        source: 'walk-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#10b981', 'line-width': 5.5, 'line-opacity': 0.95 },
      });

      map.addLayer({
        id: 'walk-route-arrows',
        type: 'symbol',
        source: 'walk-route',
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 95,
          'icon-image': 'route-arrow',
          'icon-size': 0.75,
          'icon-allow-overlap': true,
        },
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      mapReadyRef.current = false;
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      markerElRef.current = null;
    };
    // Initialize map once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position
  useEffect(() => {
    markerRef.current?.setLngLat([startPoint.lng, startPoint.lat]);
  }, [startPoint]);

  // Sync marker tooltip on language change
  useEffect(() => {
    if (markerElRef.current) {
      markerElRef.current.title = markerTitle;
    }
  }, [markerTitle]);

  // Fly to GPS location when requested
  useEffect(() => {
    if (flyTrigger === 0 || !mapRef.current) return;
    mapRef.current.flyTo({
      center: [startPoint.lng, startPoint.lat],
      zoom: Math.max(mapRef.current.getZoom(), 14.8),
      speed: 1.4,
    });
    // Only fly when flyTrigger increments
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTrigger]);

  // Update route GeoJSON layer and fit bounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;

    const source = map.getSource('walk-route') as maplibregl.GeoJSONSource | undefined;
    if (!source) return;

    type SourceData = Parameters<maplibregl.GeoJSONSource['setData']>[0];
    source.setData((route ?? EMPTY_COLLECTION) as SourceData);

    const coords = route?.features[0]?.geometry.coordinates;
    if (!coords?.length) return;

    const bounds = coords.reduce(
      (acc, coord) => acc.extend([coord[0], coord[1]]),
      new maplibregl.LngLatBounds(
        [coords[0][0], coords[0][1]],
        [coords[0][0], coords[0][1]],
      ),
    );

    const isMobile = window.innerWidth <= 640;
    const padding = isMobile
      ? { top: 48, right: 40, bottom: Math.round(window.innerHeight * 0.56), left: 40 }
      : { top: 64, right: 64, bottom: 64, left: 420 };

    map.fitBounds(bounds, { padding, duration: 900, maxZoom: 16.5 });
  }, [route]);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}

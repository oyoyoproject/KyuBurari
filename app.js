(() => {
  'use strict';

  const { t, formatDuration, formatNumber, applyTranslations, setLanguage, getLanguage } = window.KyuI18n;

  // --- Constants ---
  const STORAGE_KEY = 'kyuburari_ors_api_key';
  const ORS_ENDPOINT = 'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';
  const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
  // ORS foot-walking base speed is 5.0 km/h (~83.33 m/min)
  const WALKING_METERS_PER_MIN = 5000 / 60;
  // Pre-compensate for ~1.25x urban street grid detour vs straight-line polygon perimeter
  const DETOUR_FACTOR = 0.8;
  const MIN_LOOP_LENGTH = 300;
  const DEFAULT_CENTER = { lng: 126.9780, lat: 37.5665 }; // Seoul City Hall

  // --- State ---
  let startPoint = { ...DEFAULT_CENTER };
  let locationSourceKey = 'location.default';
  let currentSeed = null;
  let lastSummary = null;
  let isGenerating = false;
  let mapReady = false;
  let currentRouteGeoJSON = null;

  // --- DOM Elements ---
  const langSelect = document.getElementById('langSelect');
  const openKeyModalBtn = document.getElementById('openKeyModalBtn');
  const keyStatusText = document.getElementById('keyStatusText');
  const locationSourceLabel = document.getElementById('locationSourceLabel');
  const locationCoordsLabel = document.getElementById('locationCoordsLabel');
  const gpsBtn = document.getElementById('gpsBtn');
  const minutesSlider = document.getElementById('minutesSlider');
  const minutesInput = document.getElementById('minutesInput');
  const targetDistHint = document.getElementById('targetDistHint');
  const presetChips = document.querySelectorAll('.chip');
  const generateBtn = document.getElementById('generateBtn');
  const generateBtnText = document.getElementById('generateBtnText');
  const rerollBtn = document.getElementById('rerollBtn');
  const statusBanner = document.getElementById('statusBanner');
  const resultCard = document.getElementById('resultCard');
  const clearRouteBtn = document.getElementById('clearRouteBtn');
  const statDuration = document.getElementById('statDuration');
  const statDistance = document.getElementById('statDistance');
  const statSteps = document.getElementById('statSteps');
  const statSeed = document.getElementById('statSeed');

  // Modal DOM
  const keyModalBackdrop = document.getElementById('keyModalBackdrop');
  const closeKeyModalBtn = document.getElementById('closeKeyModalBtn');
  const cancelKeyBtn = document.getElementById('cancelKeyBtn');
  const saveKeyBtn = document.getElementById('saveKeyBtn');
  const deleteKeyBtn = document.getElementById('deleteKeyBtn');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const toggleKeyVisBtn = document.getElementById('toggleKeyVisBtn');
  const persistKeyCheckbox = document.getElementById('persistKeyCheckbox');

  // --- Storage Wrapper (localStorage default + sessionStorage option for shared PCs) ---
  let memoryKeyFallback = '';
  const keyStore = {
    get() {
      try {
        const persisted = localStorage.getItem(STORAGE_KEY);
        if (persisted) return { value: persisted, persisted: true };
      } catch (_) {
        // Ignore storage access errors
      }
      try {
        const sessionVal = sessionStorage.getItem(STORAGE_KEY);
        if (sessionVal) return { value: sessionVal, persisted: false };
      } catch (_) {
        // Ignore
      }
      return { value: memoryKeyFallback, persisted: false };
    },
    set(val, persistInLocal = true) {
      memoryKeyFallback = val;
      try {
        if (persistInLocal) {
          localStorage.setItem(STORAGE_KEY, val);
          sessionStorage.removeItem(STORAGE_KEY);
        } else {
          sessionStorage.setItem(STORAGE_KEY, val);
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (_) {
        // Fallback to in-memory variable if browser blocks web storage
      }
    },
    clear() {
      memoryKeyFallback = '';
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        // Ignore
      }
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        // Ignore
      }
    }
  };

  // --- API Key Helpers (BYOK) ---
  function getApiKey() {
    const { value } = keyStore.get();
    return (value || '').replace(/^Bearer\s+/i, '').trim();
  }

  function updateKeyStatusUI() {
    const hasKey = Boolean(getApiKey());
    if (hasKey) {
      openKeyModalBtn.classList.remove('missing');
      keyStatusText.textContent = t('key.set');
    } else {
      openKeyModalBtn.classList.add('missing');
      keyStatusText.textContent = t('key.missing');
    }
  }

  function openKeyModal() {
    const { value, persisted } = keyStore.get();
    const cleaned = (value || '').replace(/^Bearer\s+/i, '').trim();
    apiKeyInput.value = cleaned;
    apiKeyInput.type = 'password';
    toggleKeyVisBtn.textContent = t('modal.show');
    persistKeyCheckbox.checked = cleaned ? persisted : true;
    deleteKeyBtn.style.display = cleaned ? 'inline-block' : 'none';
    keyModalBackdrop.classList.add('open');
    setTimeout(() => apiKeyInput.focus(), 50);
  }

  function closeKeyModal() {
    keyModalBackdrop.classList.remove('open');
  }

  openKeyModalBtn.addEventListener('click', openKeyModal);
  closeKeyModalBtn.addEventListener('click', closeKeyModal);
  cancelKeyBtn.addEventListener('click', closeKeyModal);
  keyModalBackdrop.addEventListener('click', (e) => {
    if (e.target === keyModalBackdrop) closeKeyModal();
  });

  toggleKeyVisBtn.addEventListener('click', () => {
    const isHidden = apiKeyInput.type === 'password';
    apiKeyInput.type = isHidden ? 'text' : 'password';
    toggleKeyVisBtn.textContent = isHidden ? t('modal.hide') : t('modal.show');
  });

  saveKeyBtn.addEventListener('click', () => {
    const cleaned = apiKeyInput.value.replace(/^Bearer\s+/i, '').trim();
    if (!cleaned) {
      apiKeyInput.focus();
      return;
    }
    keyStore.set(cleaned, persistKeyCheckbox.checked);
    updateKeyStatusUI();
    hideStatus();
    closeKeyModal();
  });

  apiKeyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveKeyBtn.click();
    if (e.key === 'Escape') closeKeyModal();
  });

  deleteKeyBtn.addEventListener('click', () => {
    keyStore.clear();
    apiKeyInput.value = '';
    updateKeyStatusUI();
    closeKeyModal();
    showStatus(t('status.keyDeleted'), 'info');
  });

  // --- Status Banner Helpers ---
  function showStatus(message, type = 'error') {
    statusBanner.textContent = message;
    statusBanner.className = `status-banner ${type}`;
  }

  function hideStatus() {
    statusBanner.textContent = '';
    statusBanner.className = 'status-banner';
  }

  // --- Formatting Helpers ---
  function formatDistance(meters) {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(2)} km`;
  }

  // --- Duration Sync ---
  function syncDurationUI(minutes) {
    const clamped = Math.min(240, Math.max(5, Number(minutes) || 30));
    minutesInput.value = clamped;
    minutesSlider.value = Math.min(120, Math.max(10, clamped));

    const estMeters = clamped * WALKING_METERS_PER_MIN;
    targetDistHint.textContent = t('duration.hintMax', { dist: formatDistance(estMeters) });

    presetChips.forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.minutes) === clamped);
    });
  }

  minutesSlider.addEventListener('input', (e) => {
    syncDurationUI(e.target.value);
  });

  minutesInput.addEventListener('change', (e) => {
    syncDurationUI(e.target.value);
  });

  minutesInput.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (val >= 5 && val <= 240) {
      minutesSlider.value = Math.min(120, Math.max(10, val));
      targetDistHint.textContent = t('duration.hintMax', { dist: formatDistance(val * WALKING_METERS_PER_MIN) });
      presetChips.forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.minutes) === val);
      });
    }
  });

  presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      syncDurationUI(Number(chip.dataset.minutes));
    });
  });

  // --- Initialize MapLibre GL JS with OpenFreeMap ---
  const map = new maplibregl.Map({
    container: 'map',
    style: OPENFREEMAP_STYLE,
    center: [startPoint.lng, startPoint.lat],
    zoom: 14.2,
    attributionControl: true
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  // Draggable Start/End Marker
  const markerEl = document.createElement('div');
  markerEl.className = 'start-marker';
  markerEl.title = t('location.markerTitle');
  markerEl.textContent = '🚩';

  const startMarker = new maplibregl.Marker({
    element: markerEl,
    draggable: true
  })
    .setLngLat([startPoint.lng, startPoint.lat])
    .addTo(map);

  function setStartLocation(lng, lat, sourceKey, shouldFly = false) {
    startPoint = { lng, lat };
    locationSourceKey = sourceKey;
    startMarker.setLngLat([lng, lat]);
    locationSourceLabel.textContent = t(sourceKey);
    locationCoordsLabel.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    if (shouldFly) {
      map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 14.8), speed: 1.4 });
    }
  }

  startMarker.on('dragend', () => {
    const pos = startMarker.getLngLat();
    setStartLocation(pos.lng, pos.lat, 'location.drag', false);
  });

  map.on('click', (e) => {
    setStartLocation(e.lngLat.lng, e.lngLat.lat, 'location.click', false);
  });

  // Create directional chevron image for the route line
  function createRouteArrowImage() {
    const size = 28;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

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

  function ensureRouteLayers() {
    if (!map.hasImage('route-arrow')) {
      map.addImage('route-arrow', createRouteArrowImage());
    }

    if (!map.getSource('walk-route')) {
      map.addSource('walk-route', {
        type: 'geojson',
        data: currentRouteGeoJSON || {
          type: 'FeatureCollection',
          features: []
        }
      });
    }

    if (!map.getLayer('walk-route-casing')) {
      map.addLayer({
        id: 'walk-route-casing',
        type: 'line',
        source: 'walk-route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#064e3b',
          'line-width': 9,
          'line-opacity': 0.32
        }
      });
    }

    if (!map.getLayer('walk-route-line')) {
      map.addLayer({
        id: 'walk-route-line',
        type: 'line',
        source: 'walk-route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#10b981',
          'line-width': 5.5,
          'line-opacity': 0.95
        }
      });
    }

    if (!map.getLayer('walk-route-arrows')) {
      map.addLayer({
        id: 'walk-route-arrows',
        type: 'symbol',
        source: 'walk-route',
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 95,
          'icon-image': 'route-arrow',
          'icon-size': 0.75,
          'icon-allow-overlap': true
        }
      });
    }
  }

  map.on('load', () => {
    mapReady = true;
    ensureRouteLayers();
  });

  // --- GPS Geolocation ---
  function locateUser(silentOnFail = false) {
    if (!navigator.geolocation) {
      if (!silentOnFail) {
        showStatus(t('status.geoUnsupported'), 'error');
      }
      return;
    }

    gpsBtn.disabled = true;
    gpsBtn.textContent = t('location.gpsBtnLoading');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        gpsBtn.disabled = false;
        gpsBtn.textContent = t('location.gpsBtn');
        hideStatus();
        setStartLocation(
          pos.coords.longitude,
          pos.coords.latitude,
          'location.gps',
          true
        );
      },
      (err) => {
        gpsBtn.disabled = false;
        gpsBtn.textContent = t('location.gpsBtn');
        if (!silentOnFail) {
          let msg = t('status.geoGeneric');
          if (!window.isSecureContext) {
            msg = t('status.geoInsecure');
          } else if (err.code === 1) {
            msg = t('status.geoDenied');
          } else if (err.code === 3) {
            msg = t('status.geoTimeout');
          }
          showStatus(msg, 'error');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000
      }
    );
  }

  gpsBtn.addEventListener('click', () => locateUser(false));

  // --- Fit Route Bounds Responsively ---
  function fitRouteBounds(coordinates) {
    if (!coordinates || !coordinates.length) return;
    const bounds = coordinates.reduce(
      (acc, coord) => acc.extend([coord[0], coord[1]]),
      new maplibregl.LngLatBounds([coordinates[0][0], coordinates[0][1]], [coordinates[0][0], coordinates[0][1]])
    );

    const isMobile = window.innerWidth <= 640;
    const padding = isMobile
      ? { top: 48, right: 40, bottom: Math.round(window.innerHeight * 0.56), left: 40 }
      : { top: 64, right: 64, bottom: 64, left: 420 };

    map.fitBounds(bounds, { padding, duration: 900, maxZoom: 16.5 });
  }

  // --- Clear Route ---
  function clearRoute() {
    currentRouteGeoJSON = null;
    lastSummary = null;
    if (mapReady && map.getSource('walk-route')) {
      map.getSource('walk-route').setData({
        type: 'FeatureCollection',
        features: []
      });
    }
    resultCard.classList.remove('visible');
    rerollBtn.classList.remove('visible');
  }

  function renderRouteSummary() {
    if (!lastSummary) return;
    statDuration.textContent = formatDuration(lastSummary.duration);
    statDistance.textContent = formatDistance(lastSummary.distance);
    const estimatedSteps = Math.round(lastSummary.distance / 0.7);
    statSteps.textContent = t('result.steps', { steps: formatNumber(estimatedSteps) });
    statSeed.textContent = t('result.seed', { seed: currentSeed });
  }

  clearRouteBtn.addEventListener('click', clearRoute);

  // --- ORS Round-Trip API Call Helper ---
  async function fetchRoundTripGeoJSON(apiKey, length, points, seed) {
    const response = await fetch(ORS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Accept': 'application/json, application/geo+json',
        'Content-Type': 'application/json',
        'Authorization': apiKey
      },
      body: JSON.stringify({
        coordinates: [[startPoint.lng, startPoint.lat]],
        options: {
          round_trip: {
            length,
            points,
            seed
          }
        }
      })
    });

    if (!response.ok) {
      let errDetail = '';
      try {
        const errJson = await response.json();
        errDetail = errJson?.error?.message || errJson?.message || '';
      } catch (_) {
        // ignore json parse failure
      }

      if (response.status === 401 || response.status === 403) {
        openKeyModal();
        throw new Error(t('status.apiUnauthorized'));
      }
      if (response.status === 429) {
        throw new Error(t('status.apiRateLimit'));
      }
      if (errDetail.toLowerCase().includes('routable point')) {
        throw new Error(t('status.apiNoRoutable'));
      }
      throw new Error(errDetail ? t('status.apiFailedWithDetail', { detail: errDetail }) : t('status.apiHttpError', { status: response.status }));
    }

    const geojson = await response.json();
    const feature = geojson?.features?.[0];
    const summary = feature?.properties?.summary;
    const coordinates = feature?.geometry?.coordinates;

    if (!feature || !summary || !coordinates?.length) {
      throw new Error(t('status.apiInvalidData'));
    }

    return geojson;
  }

  // --- Generate Round-Trip Walking Route ---
  async function generateLoopRoute() {
    if (isGenerating) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      openKeyModal();
      showStatus(t('status.keyRequired'), 'info');
      return;
    }

    const minutes = Math.min(240, Math.max(5, Number(minutesInput.value) || 30));
    syncDurationUI(minutes);

    const targetSeconds = minutes * 60;
    // Apply 0.8x detour compensation so actual road distance lands near or within target time
    const initialLength = Math.max(
      MIN_LOOP_LENGTH,
      Math.round(minutes * WALKING_METERS_PER_MIN * DETOUR_FACTOR)
    );
    const shapingPoints = minutes <= 20 ? 3 : minutes <= 55 ? 4 : 5;

    // Pick a new seed different from the previous one
    let nextSeed = Math.floor(Math.random() * 90000) + 10000;
    if (nextSeed === currentSeed) nextSeed += 1;
    currentSeed = nextSeed;

    isGenerating = true;
    hideStatus();
    generateBtn.disabled = true;
    rerollBtn.disabled = true;
    generateBtn.classList.add('loading');
    generateBtnText.textContent = t('action.generating');

    try {
      let geojson = await fetchRoundTripGeoJSON(apiKey, initialLength, shapingPoints, currentSeed);
      let summary = geojson.features[0].properties.summary;

      // If returned duration still exceeds target minutes (rounded), shrink proportionally once with same seed
      if (Math.round(summary.duration / 60) > minutes && initialLength > MIN_LOOP_LENGTH) {
        const shrinkRatio = (targetSeconds * 0.93) / summary.duration;
        const retryLength = Math.max(MIN_LOOP_LENGTH, Math.round(initialLength * shrinkRatio));

        if (retryLength < initialLength) {
          generateBtnText.textContent = t('action.adjusting');
          try {
            const retryGeoJSON = await fetchRoundTripGeoJSON(apiKey, retryLength, shapingPoints, currentSeed);
            const retrySummary = retryGeoJSON.features[0].properties.summary;
            if (retrySummary.duration < summary.duration) {
              geojson = retryGeoJSON;
              summary = retrySummary;
            }
          } catch (_) {
            // Keep initial valid route if retry hits rate limit or snapping issue
          }
        }
      }

      const coordinates = geojson.features[0].geometry.coordinates;

      currentRouteGeoJSON = geojson;
      lastSummary = summary;
      if (mapReady) {
        ensureRouteLayers();
        map.getSource('walk-route').setData(geojson);
      }

      // Update Summary UI
      renderRouteSummary();

      resultCard.classList.add('visible');
      rerollBtn.classList.add('visible');

      fitRouteBounds(coordinates);
    } catch (err) {
      if (err instanceof TypeError) {
        showStatus(t('status.networkError'), 'error');
      } else {
        showStatus(err.message || t('status.unknownError'), 'error');
      }
    } finally {
      isGenerating = false;
      generateBtn.disabled = false;
      rerollBtn.disabled = false;
      generateBtn.classList.remove('loading');
      generateBtnText.textContent = t('action.generate');
    }
  }

  generateBtn.addEventListener('click', generateLoopRoute);
  rerollBtn.addEventListener('click', generateLoopRoute);

  function refreshDynamicText() {
    updateKeyStatusUI();
    locationSourceLabel.textContent = t(locationSourceKey);
    markerEl.title = t('location.markerTitle');
    syncDurationUI(minutesInput.value);
    renderRouteSummary();
    toggleKeyVisBtn.textContent = apiKeyInput.type === 'password' ? t('modal.show') : t('modal.hide');
    gpsBtn.textContent = gpsBtn.disabled ? t('location.gpsBtnLoading') : t('location.gpsBtn');
  }

  langSelect.addEventListener('change', (e) => {
    setLanguage(e.target.value);
    refreshDynamicText();
  });

  // --- Initial Boot ---
  langSelect.value = getLanguage();
  applyTranslations();
  refreshDynamicText();

  // Prompt for BYOK key immediately if not yet stored
  if (!getApiKey()) {
    openKeyModal();
  }

  // Silently attempt initial GPS positioning if available
  locateUser(true);
})();

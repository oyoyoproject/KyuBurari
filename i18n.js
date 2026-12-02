(() => {
  'use strict';

  const LANG_STORAGE_KEY = 'kyuburari_lang';
  const SUPPORTED_LANGS = ['ko', 'en', 'ja'];

  const TRANSLATIONS = {
    ko: {
      'app.pageTitle': 'KyuBurari — 즉흥 원점 회귀 산책 코스 생성기',
      'app.subtitle': '원점 회귀 즉흥 산책 루프',
      'panel.ariaLabel': '산책 경로 설정 패널',
      'lang.ariaLabel': '언어 선택',
      'key.tooltip': 'OpenRouteService API 키 설정',
      'key.set': 'API 키 설정됨',
      'key.missing': 'API 키 입력 필요',
      'location.title': '출발 · 도착 지점',
      'location.hint': '지도 클릭 또는 핀 드래그 가능',
      'location.default': '기본 위치 (서울시청)',
      'location.gps': '현재 GPS 위치',
      'location.drag': '핀 드래그 지정 위치',
      'location.click': '지도 클릭 위치',
      'location.gpsBtn': '📍 현위치',
      'location.gpsBtnLoading': '📡 확인 중...',
      'location.gpsBtnTitle': '현재 GPS 위치로 이동',
      'location.markerTitle': '출발 · 도착 지점 (드래그하여 이동 가능)',
      'duration.title': '목표 산책 시간',
      'duration.sliderAria': '목표 산책 시간 슬라이더',
      'duration.unit': '분',
      'duration.presetsAria': '산책 시간 빠른 선택',
      'duration.preset15': '15분',
      'duration.preset30': '30분',
      'duration.preset45': '45분',
      'duration.preset60': '60분',
      'duration.preset90': '90분',
      'duration.hintMax': '약 {dist} 이내',
      'action.generate': '루프 경로 생성하기',
      'action.generating': '산책로 탐색 중...',
      'action.adjusting': '시간에 맞춰 경로 조정 중...',
      'action.reroll': '🎲 다른 코스',
      'action.rerollTitle': '같은 시간으로 다른 방향의 산책 코스 뽑기',
      'result.badge': '✨ 원점 회귀 코스 완성',
      'result.clear': '경로 지우기',
      'result.durationLabel': '예상 소요 시간',
      'result.distanceLabel': '총 이동 거리',
      'result.steps': '예상 걸음 수 약 {steps}보',
      'result.seed': '코스 시드 #{seed}',
      'map.hint': '지도를 클릭하면 해당 위치를 기준으로 새 출발점이 지정됩니다.',
      'modal.title': '🔑 OpenRouteService API 키 설정',
      'modal.closeAria': '닫기',
      'modal.descPrefix': '도보 원점 회귀 경로(',
      'modal.descMid': ')를 생성하려면 ',
      'modal.portalLink': 'HeiGIT / OpenRouteService 계정 포털',
      'modal.descSuffix': '에서 무료 API 키를 발급받아 입력해 주세요.',
      'modal.placeholder': 'ORS API 키 붙여넣기 (예: 5b3ce3597851...)',
      'modal.show': '보기',
      'modal.hide': '숨김',
      'modal.persistLabel': '이 브라우저에 계속 저장 (localStorage, 공용 PC는 해제 권장)',
      'modal.byokTitle': 'BYOK (Bring Your Own Key)',
      'modal.byokDesc': '입력한 API 키는 별도 백엔드 서버로 전송되지 않으며, 현재 브라우저에만 보관되어 HeiGIT API 직접 호출 시에만 사용됩니다.',
      'modal.delete': '키 삭제',
      'modal.cancel': '나중에',
      'modal.save': '저장하기',
      'status.keyDeleted': '저장된 OpenRouteService API 키가 삭제되었습니다.',
      'status.keyRequired': '먼저 OpenRouteService API 키를 입력해 주세요.',
      'status.geoUnsupported': '이 브라우저에서는 GPS 위치 기능을 지원하지 않습니다. 지도를 직접 클릭해 주세요.',
      'status.geoGeneric': '현재 위치를 가져오지 못했습니다. 지도를 클릭하여 출발점을 설정해 주세요.',
      'status.geoInsecure': '보안 연결(HTTPS 또는 localhost)이 아닌 환경에서는 브라우저가 GPS를 제한합니다. 지도를 직접 클릭해 주세요.',
      'status.geoDenied': '위치 권한이 거부되었습니다. 브라우저 권한을 허용하거나 지도를 직접 클릭해 주세요.',
      'status.geoTimeout': 'GPS 응답 시간이 초과되었습니다. 실외에서 다시 시도하거나 지도를 클릭해 주세요.',
      'status.apiUnauthorized': 'API 키가 유효하지 않거나 권한이 없습니다. 키를 다시 확인해 주세요.',
      'status.apiRateLimit': 'OpenRouteService 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.',
      'status.apiNoRoutable': '선택한 지점 근처에서 도보 가능한 길을 찾을 수 없습니다. 도로·산책로 근처를 클릭해 주세요.',
      'status.apiFailedWithDetail': '경로 생성 실패: {detail}',
      'status.apiHttpError': 'API 요청 오류가 발생했습니다 (HTTP {status}).',
      'status.apiInvalidData': '유효한 산책 경로 데이터를 받지 못했습니다. 다른 위치를 선택해 보세요.',
      'status.networkError': '네트워크 연결 또는 CORS 오류가 발생했습니다. 인터넷 연결과 API 키를 확인해 주세요.',
      'status.unknownError': '경로 생성 중 알 수 없는 오류가 발생했습니다.'
    },
    en: {
      'app.pageTitle': 'KyuBurari — Spontaneous Round-Trip Walk Generator',
      'app.subtitle': 'Spontaneous round-trip walk loop',
      'panel.ariaLabel': 'Walking route settings panel',
      'lang.ariaLabel': 'Select language',
      'key.tooltip': 'OpenRouteService API key settings',
      'key.set': 'API Key Set',
      'key.missing': 'API Key Needed',
      'location.title': 'Start & End Point',
      'location.hint': 'Click map or drag pin',
      'location.default': 'Default (Seoul City Hall)',
      'location.gps': 'Current GPS Location',
      'location.drag': 'Pinned Location',
      'location.click': 'Map Click Location',
      'location.gpsBtn': '📍 My Location',
      'location.gpsBtnLoading': '📡 Locating...',
      'location.gpsBtnTitle': 'Move to current GPS location',
      'location.markerTitle': 'Start & End Point (drag to move)',
      'duration.title': 'Target Walk Time',
      'duration.sliderAria': 'Target walk time slider',
      'duration.unit': 'min',
      'duration.presetsAria': 'Quick walk time presets',
      'duration.preset15': '15m',
      'duration.preset30': '30m',
      'duration.preset45': '45m',
      'duration.preset60': '60m',
      'duration.preset90': '90m',
      'duration.hintMax': 'Up to ~{dist}',
      'action.generate': 'Generate Loop Route',
      'action.generating': 'Finding route...',
      'action.adjusting': 'Adjusting to fit time...',
      'action.reroll': '🎲 Reroll',
      'action.rerollTitle': 'Generate a different loop direction for the same duration',
      'result.badge': '✨ Loop Route Ready',
      'result.clear': 'Clear',
      'result.durationLabel': 'Est. Duration',
      'result.distanceLabel': 'Total Distance',
      'result.steps': '~{steps} steps',
      'result.seed': 'Seed #{seed}',
      'map.hint': 'Click anywhere on the map to set a new starting point.',
      'modal.title': '🔑 OpenRouteService API Key',
      'modal.closeAria': 'Close',
      'modal.descPrefix': 'To generate a walking loop (',
      'modal.descMid': '), get a free API key from the ',
      'modal.portalLink': 'HeiGIT / OpenRouteService Portal',
      'modal.descSuffix': '.',
      'modal.placeholder': 'Paste ORS API key (e.g., 5b3ce3597851...)',
      'modal.show': 'Show',
      'modal.hide': 'Hide',
      'modal.persistLabel': 'Keep saved in this browser (localStorage; uncheck on shared PCs)',
      'modal.byokTitle': 'BYOK (Bring Your Own Key)',
      'modal.byokDesc': 'Your API key is never sent to any third-party backend. It stays in your browser and is only used for direct HeiGIT API calls.',
      'modal.delete': 'Delete Key',
      'modal.cancel': 'Later',
      'modal.save': 'Save',
      'status.keyDeleted': 'Saved OpenRouteService API key has been deleted.',
      'status.keyRequired': 'Please enter your OpenRouteService API key first.',
      'status.geoUnsupported': 'Geolocation is not supported in this browser. Please click on the map instead.',
      'status.geoGeneric': 'Could not get your current location. Please click on the map to set a starting point.',
      'status.geoInsecure': 'GPS requires a secure context (HTTPS or localhost). Please click on the map instead.',
      'status.geoDenied': 'Location permission was denied. Allow access or click directly on the map.',
      'status.geoTimeout': 'GPS request timed out. Try again outdoors or click on the map.',
      'status.apiUnauthorized': 'Invalid or unauthorized API key. Please check your key.',
      'status.apiRateLimit': 'OpenRouteService rate limit exceeded. Please try again shortly.',
      'status.apiNoRoutable': 'No walkable path found near that point. Please click closer to a road or trail.',
      'status.apiFailedWithDetail': 'Route failed: {detail}',
      'status.apiHttpError': 'API request error (HTTP {status}).',
      'status.apiInvalidData': 'Received invalid route data. Please try another location.',
      'status.networkError': 'Network or CORS error occurred. Please check your connection and API key.',
      'status.unknownError': 'An unknown error occurred while generating the route.'
    },
    ja: {
      'app.pageTitle': 'KyuBurari — 即興・周回散歩ルート生成',
      'app.subtitle': '出発地に戻る即興散歩ループ',
      'panel.ariaLabel': '散歩ルート設定パネル',
      'lang.ariaLabel': '言語を選択',
      'key.tooltip': 'OpenRouteService APIキー設定',
      'key.set': 'APIキー設定済',
      'key.missing': 'APIキー未設定',
      'location.title': '出発・到着地点',
      'location.hint': '地図クリック・ピンのドラッグ可',
      'location.default': '初期位置（ソウル市庁）',
      'location.gps': '現在のGPS位置',
      'location.drag': 'ドラッグ指定位置',
      'location.click': '地図クリック位置',
      'location.gpsBtn': '📍 現在地',
      'location.gpsBtnLoading': '📡 取得中...',
      'location.gpsBtnTitle': '現在のGPS位置へ移動',
      'location.markerTitle': '出発・到着地点（ドラッグで移動可）',
      'duration.title': '目標の散歩時間',
      'duration.sliderAria': '目標の散歩時間スライダー',
      'duration.unit': '分',
      'duration.presetsAria': '散歩時間のクイック選択',
      'duration.preset15': '15分',
      'duration.preset30': '30分',
      'duration.preset45': '45分',
      'duration.preset60': '60分',
      'duration.preset90': '90分',
      'duration.hintMax': '約 {dist} 以内',
      'action.generate': 'ループルートを作成',
      'action.generating': 'ルート検索中...',
      'action.adjusting': '時間に合わせて調整中...',
      'action.reroll': '🎲 別ルート',
      'action.rerollTitle': '同じ時間で別方向の散歩コースを探す',
      'result.badge': '✨ 周回コース完成',
      'result.clear': 'クリア',
      'result.durationLabel': '予想所要時間',
      'result.distanceLabel': '総移動距離',
      'result.steps': '予想歩数 約{steps}歩',
      'result.seed': 'シード #{seed}',
      'map.hint': '地図をクリックすると、その場所を新しい出発地に設定します。',
      'modal.title': '🔑 OpenRouteService APIキー設定',
      'modal.closeAria': '閉じる',
      'modal.descPrefix': '徒歩の周回ルート（',
      'modal.descMid': '）を作成するには、',
      'modal.portalLink': 'HeiGIT / OpenRouteService ポータル',
      'modal.descSuffix': 'で無料APIキーを取得して入力してください。',
      'modal.placeholder': 'ORS APIキーを貼り付け（例: 5b3ce3597851...）',
      'modal.show': '表示',
      'modal.hide': '非表示',
      'modal.persistLabel': 'このブラウザに保存する（localStorage・共有PCではオフ推奨）',
      'modal.byokTitle': 'BYOK (Bring Your Own Key)',
      'modal.byokDesc': '入力したAPIキーは外部サーバーへ送信されず、お使いのブラウザ内のみに保存され、HeiGIT APIの直接呼び出しにのみ使用されます。',
      'modal.delete': 'キー削除',
      'modal.cancel': '後で',
      'modal.save': '保存する',
      'status.keyDeleted': '保存されていた OpenRouteService APIキーを削除しました。',
      'status.keyRequired': '先に OpenRouteService APIキーを入力してください。',
      'status.geoUnsupported': 'このブラウザはGPS位置情報に対応していません。地図を直接クリックしてください。',
      'status.geoGeneric': '現在地を取得できませんでした。地図をクリックして出発地を設定してください。',
      'status.geoInsecure': '安全な接続（HTTPSまたはlocalhost）以外ではGPSが制限されます。地図を直接クリックしてください。',
      'status.geoDenied': '位置情報の権限が拒否されました。ブラウザの許可設定を行うか地図をクリックしてください。',
      'status.geoTimeout': 'GPSの応答がタイムアウトしました。屋外で再試行するか地図をクリックしてください。',
      'status.apiUnauthorized': 'APIキーが無効または権限がありません。キーを確認してください。',
      'status.apiRateLimit': 'OpenRouteServiceの利用制限に達しました。しばらくしてからお試しください。',
      'status.apiNoRoutable': '選択した地点の近くに歩行可能な道が見つかりません。道路や歩道の近くをクリックしてください。',
      'status.apiFailedWithDetail': 'ルート作成失敗: {detail}',
      'status.apiHttpError': 'APIリクエストエラーが発生しました (HTTP {status})。',
      'status.apiInvalidData': '有効なルートデータを取得できませんでした。別の場所をお試しください。',
      'status.networkError': 'ネットワークまたはCORSエラーが発生しました。接続とAPIキーを確認してください。',
      'status.unknownError': 'ルート作成中に不明なエラーが発生しました。'
    }
  };

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (_) {
      // Ignore storage access errors
    }
    const navLang = (navigator.language || 'en').toLowerCase();
    if (navLang.startsWith('ko')) return 'ko';
    if (navLang.startsWith('ja')) return 'ja';
    return 'en';
  }

  let currentLang = detectInitialLang();

  function t(key, params = {}) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    const template = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    return template.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
  }

  function formatDuration(seconds) {
    const totalMin = Math.max(1, Math.round(seconds / 60));
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;

    if (currentLang === 'ko') {
      if (totalMin < 60) return `${totalMin}분`;
      return mins > 0 ? `${hrs}시간 ${mins}분` : `${hrs}시간`;
    }
    if (currentLang === 'ja') {
      if (totalMin < 60) return `${totalMin}分`;
      return mins > 0 ? `${hrs}時間${mins}分` : `${hrs}時間`;
    }
    if (totalMin < 60) return `${totalMin} min`;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }

  function formatNumber(num) {
    const locale = currentLang === 'ko' ? 'ko-KR' : currentLang === 'ja' ? 'ja-JP' : 'en-US';
    return num.toLocaleString(locale);
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.title = t('app.pageTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = t(el.dataset.i18nTitle);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
    });
  }

  function setLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (_) {
      // Ignore storage access errors
    }
    applyTranslations();
  }

  function getLanguage() {
    return currentLang;
  }

  window.KyuI18n = {
    t,
    formatDuration,
    formatNumber,
    applyTranslations,
    setLanguage,
    getLanguage
  };
})();

/**
 * SKYCAST — Smart Weather Intelligence Dashboard Controller
 * Manages search, debounced autocomplete, geolocation, favourites, recent history,
 * unit conversions, light/dark themes, and live DOM updates.
 */

import { fetchCompleteWeather, geocodeCity, SkycastApiError } from './api.js';
import {
  classifyUsAqi,
  getCompassBearing,
  getWeatherIconSvg,
  interpretWeatherCode,
} from './icons.js';

const STORAGE_KEYS = {
  UNIT: 'skycast_unit',
  THEME: 'skycast_theme',
  FAVOURITES: 'skycast_favourites',
  RECENT: 'skycast_recent',
  LAST_LOCATION: 'skycast_last_location',
};

const QUICK_DEFAULT_CITIES = [
  { name: 'Chennai', region: 'Tamil Nadu', country: 'India', latitude: 13.0878, longitude: 80.2785, timezone: 'Asia/Kolkata' },
  { name: 'London', region: 'England', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257, timezone: 'Europe/London' },
  { name: 'Tokyo', region: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.6917, timezone: 'Asia/Tokyo' },
  { name: 'New York', region: 'New York', country: 'United States', latitude: 40.7143, longitude: -74.006, timezone: 'America/New_York' },
  { name: 'Singapore', region: '', country: 'Singapore', latitude: 1.2897, longitude: 103.8501, timezone: 'Asia/Singapore' },
  { name: 'Sydney', region: 'New South Wales', country: 'Australia', latitude: -33.8679, longitude: 151.2073, timezone: 'Australia/Sydney' },
];

const state = {
  unit: readStorage(STORAGE_KEYS.UNIT, 'celsius') === 'fahrenheit' ? 'fahrenheit' : 'celsius',
  theme: readStorage(STORAGE_KEYS.THEME, 'light') === 'dark' ? 'dark' : 'light',
  favourites: readStorageJson(STORAGE_KEYS.FAVOURITES, []),
  recent: readStorageJson(STORAGE_KEYS.RECENT, []),
  activeLocation: null,
  weatherData: null,
  isFetchingWeather: false,
  lastAction: null,
  autocompleteItems: [],
  highlightedIndex: -1,
  autocompleteTimer: null,
  autocompleteAbort: null,
  weatherAbort: null,
};

const dom = {
  body: document.body,
  sidebar: document.getElementById('app-sidebar'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  openSidebarBtn: document.getElementById('open-sidebar-btn'),
  closeSidebarBtn: document.getElementById('close-sidebar-btn'),
  sidebarLinks: Array.from(document.querySelectorAll('.sidebar-link')),

  favouritesList: document.getElementById('favourites-list'),
  favouritesEmpty: document.getElementById('favourites-empty'),
  favouritesCount: document.getElementById('favourites-count'),
  recentList: document.getElementById('recent-list'),
  recentEmpty: document.getElementById('recent-empty'),
  clearHistoryBtn: document.getElementById('clear-history-btn'),

  searchForm: document.getElementById('search-form'),
  cityInput: document.getElementById('city-input'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  searchBtn: document.getElementById('search-btn'),
  locateBtn: document.getElementById('locate-btn'),
  autocompleteList: document.getElementById('autocomplete-list'),

  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  iconSun: document.getElementById('icon-sun'),
  iconMoon: document.getElementById('icon-moon'),
  quickCitiesStrip: document.getElementById('quick-cities-strip'),

  loadingPanel: document.getElementById('loading-panel'),
  loadingDetail: document.getElementById('loading-detail'),
  errorPanel: document.getElementById('error-panel'),
  errorTitle: document.getElementById('error-title'),
  errorDesc: document.getElementById('error-desc'),
  retryBtn: document.getElementById('retry-btn'),
  fallbackCityBtn: document.getElementById('fallback-city-btn'),
  dashboardMain: document.getElementById('dashboard-main'),

  cityTitle: document.getElementById('city-title'),
  cityMeta: document.getElementById('city-meta'),
  favouriteToggleBtn: document.getElementById('favourite-toggle-btn'),
  favouriteBtnLabel: document.getElementById('favourite-btn-label'),
  refreshBtn: document.getElementById('refresh-btn'),
  heroWeatherIcon: document.getElementById('hero-weather-icon'),
  currentTemp: document.getElementById('current-temp'),
  currentTempUnit: document.getElementById('current-temp-unit'),
  weatherCondition: document.getElementById('weather-condition'),
  weatherDescription: document.getElementById('weather-description'),
  summaryFeels: document.getElementById('summary-feels'),
  summaryRange: document.getElementById('summary-range'),
  summaryPrecipProb: document.getElementById('summary-precip-prob'),

  metricHumidity: document.getElementById('metric-humidity'),
  metricHumidityNote: document.getElementById('metric-humidity-note'),
  metricWind: document.getElementById('metric-wind'),
  metricWindDir: document.getElementById('metric-wind-dir'),
  metricPressure: document.getElementById('metric-pressure'),
  metricPressureNote: document.getElementById('metric-pressure-note'),
  metricVisibility: document.getElementById('metric-visibility'),
  metricVisibilityNote: document.getElementById('metric-visibility-note'),
  metricUv: document.getElementById('metric-uv'),
  metricUvNote: document.getElementById('metric-uv-note'),
  metricSunrise: document.getElementById('metric-sunrise'),
  metricSunset: document.getElementById('metric-sunset'),

  hourlyTimezone: document.getElementById('hourly-timezone'),
  hourlyTrack: document.getElementById('hourly-track'),
  dailyList: document.getElementById('daily-list'),

  aqiObserved: document.getElementById('aqi-observed'),
  aqiContent: document.getElementById('aqi-content'),
  aqiUnavailable: document.getElementById('aqi-unavailable'),
  aqiScore: document.getElementById('aqi-score'),
  aqiRating: document.getElementById('aqi-rating'),
  aqiAdvice: document.getElementById('aqi-advice'),
  aqiMeterMarker: document.getElementById('aqi-meter-marker'),
  aqiPm25: document.getElementById('aqi-pm25'),
  aqiPm10: document.getElementById('aqi-pm10'),
  aqiO3: document.getElementById('aqi-o3'),
  aqiNo2: document.getElementById('aqi-no2'),
  aqiCo: document.getElementById('aqi-co'),
  aqiEu: document.getElementById('aqi-eu'),
};

/* ==========================================================================
   LocalStorage & Formatting Helpers
   ========================================================================== */

function readStorage(key, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage unavailability
  }
}

function readStorageJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function locationKey(loc) {
  if (!loc) return '';
  return `${Number(loc.latitude).toFixed(2)}_${Number(loc.longitude).toFixed(2)}`;
}

function convertTemp(tempC) {
  if (typeof tempC !== 'number' || Number.isNaN(tempC)) return '--';
  const val = state.unit === 'fahrenheit' ? (tempC * 9) / 5 + 32 : tempC;
  return String(Math.round(val));
}

function formatTemp(tempC) {
  const unitLabel = state.unit === 'fahrenheit' ? '°F' : '°C';
  return `${convertTemp(tempC)}${unitLabel}`;
}

function formatWind(speedKmh) {
  if (typeof speedKmh !== 'number' || Number.isNaN(speedKmh)) return '--';
  if (state.unit === 'fahrenheit') {
    return `${Math.round(speedKmh * 0.621371)} mph`;
  }
  return `${Math.round(speedKmh)} km/h`;
}

function formatVisibility(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters)) return '--';
  if (state.unit === 'fahrenheit') {
    const miles = meters / 1609.344;
    return `${miles >= 10 ? Math.round(miles) : miles.toFixed(1)} mi`;
  }
  const km = meters / 1000;
  return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
}

function formatLocalDateTime(timezone) {
  const now = new Date();
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(now);
  } catch {
    return now.toLocaleString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}

function formatIsoClock(isoStr) {
  if (!isoStr || !isoStr.includes('T')) return '--';
  const [hStr, mStr] = isoStr.split('T')[1].split(':');
  const h24 = Number(hStr);
  if (Number.isNaN(h24)) return '--';
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mStr} ${period}`;
}

function formatHourLabel(isoStr, index) {
  if (index === 0) return 'Now';
  if (!isoStr || !isoStr.includes('T')) return '--';
  const h24 = Number(isoStr.split('T')[1].split(':')[0]);
  if (Number.isNaN(h24)) return '--';
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12} ${period}`;
}

function formatDayLabel(dateStr, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

function describeHumidity(humidity) {
  if (humidity >= 80) return 'High atmospheric moisture';
  if (humidity >= 60) return 'Moderately humid air';
  if (humidity >= 35) return 'Comfortable moisture level';
  return 'Dry ambient air';
}

function describePressure(hpa) {
  if (hpa >= 1020) return 'High pressure · Stable air';
  if (hpa <= 1005) return 'Low pressure · Unsettled air';
  return 'Normal surface pressure';
}

function describeVisibility(meters) {
  const km = meters / 1000;
  if (km >= 15) return 'Clear long-range visibility';
  if (km >= 6) return 'Good horizontal visibility';
  if (km >= 2) return 'Moderate haze or mist';
  return 'Restricted visibility';
}

function describeUv(uv) {
  if (uv >= 8) return 'Very high · Sun protection needed';
  if (uv >= 6) return 'High solar radiation';
  if (uv >= 3) return 'Moderate UV exposure';
  return 'Low UV exposure';
}

/* ==========================================================================
   Theme, Units, Drawer & View States
   ========================================================================== */

function applyTheme(theme) {
  state.theme = theme;
  dom.body.setAttribute('data-theme', theme);
  writeStorage(STORAGE_KEYS.THEME, theme);

  const isDark = theme === 'dark';
  dom.iconSun.classList.toggle('is-hidden', !isDark);
  dom.iconMoon.classList.toggle('is-hidden', isDark);
  dom.themeToggleBtn.setAttribute(
    'aria-label',
    isDark ? 'Switch to light mode' : 'Switch to dark mode'
  );
}

function applyUnit(unit) {
  state.unit = unit;
  writeStorage(STORAGE_KEYS.UNIT, unit);

  const isC = unit === 'celsius';
  dom.unitCBtn.classList.toggle('is-active', isC);
  dom.unitCBtn.setAttribute('aria-pressed', String(isC));
  dom.unitFBtn.classList.toggle('is-active', !isC);
  dom.unitFBtn.setAttribute('aria-pressed', String(!isC));

  if (state.weatherData) {
    renderDashboard(state.weatherData);
  }
}

function openMobileSidebar() {
  dom.sidebar.classList.add('is-open');
  dom.sidebarOverlay.classList.remove('is-hidden');
  dom.openSidebarBtn.setAttribute('aria-expanded', 'true');
}

function closeMobileSidebar() {
  dom.sidebar.classList.remove('is-open');
  dom.sidebarOverlay.classList.add('is-hidden');
  dom.openSidebarBtn.setAttribute('aria-expanded', 'false');
}

function setLoadingState(message) {
  state.isFetchingWeather = true;
  dom.searchBtn.disabled = true;
  dom.locateBtn.disabled = true;
  dom.refreshBtn.classList.add('is-spinning');
  dom.loadingDetail.textContent =
    message || 'Fetching coordinates, meteorological forecast, and air quality from Open-Meteo...';

  dom.loadingPanel.classList.remove('is-hidden');
  dom.errorPanel.classList.add('is-hidden');
  dom.dashboardMain.classList.add('is-hidden');
}

function setErrorState(title, description) {
  state.isFetchingWeather = false;
  dom.searchBtn.disabled = false;
  dom.locateBtn.disabled = false;
  dom.refreshBtn.classList.remove('is-spinning');

  dom.errorTitle.textContent = title;
  dom.errorDesc.textContent = description;

  dom.loadingPanel.classList.add('is-hidden');
  dom.dashboardMain.classList.add('is-hidden');
  dom.errorPanel.classList.remove('is-hidden');
}

function setReadyState() {
  state.isFetchingWeather = false;
  dom.searchBtn.disabled = false;
  dom.locateBtn.disabled = false;
  dom.refreshBtn.classList.remove('is-spinning');

  dom.loadingPanel.classList.add('is-hidden');
  dom.errorPanel.classList.add('is-hidden');
  dom.dashboardMain.classList.remove('is-hidden');
}

/* ==========================================================================
   Favourites, Recent History & Quick Switch Persistence
   ========================================================================== */

function isLocationFavourited(loc) {
  const key = locationKey(loc);
  return state.favourites.some((item) => locationKey(item) === key);
}

function toggleFavourite(loc) {
  if (!loc) return;
  const key = locationKey(loc);
  const exists = state.favourites.some((item) => locationKey(item) === key);

  if (exists) {
    state.favourites = state.favourites.filter((item) => locationKey(item) !== key);
  } else {
    state.favourites = [
      {
        name: loc.name,
        region: loc.region || '',
        country: loc.country || '',
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: loc.timezone || 'auto',
      },
      ...state.favourites,
    ].slice(0, 8);
  }

  writeStorage(STORAGE_KEYS.FAVOURITES, JSON.stringify(state.favourites));
  updateFavouriteButton();
  renderSidebarLists();
}

function recordRecentLocation(loc) {
  if (!loc || !loc.name) return;
  const key = locationKey(loc);
  const entry = {
    name: loc.name,
    region: loc.region || '',
    country: loc.country || '',
    latitude: loc.latitude,
    longitude: loc.longitude,
    timezone: loc.timezone || 'auto',
  };

  state.recent = [entry, ...state.recent.filter((item) => locationKey(item) !== key)].slice(0, 6);
  writeStorage(STORAGE_KEYS.RECENT, JSON.stringify(state.recent));
  writeStorage(STORAGE_KEYS.LAST_LOCATION, JSON.stringify(entry));
  renderSidebarLists();
  renderQuickCities();
}

function clearRecentHistory() {
  state.recent = [];
  writeStorage(STORAGE_KEYS.RECENT, JSON.stringify([]));
  renderSidebarLists();
}

function updateFavouriteButton() {
  if (!state.activeLocation) return;
  const saved = isLocationFavourited(state.activeLocation);
  dom.favouriteToggleBtn.classList.toggle('is-favourited', saved);
  dom.favouriteToggleBtn.setAttribute('aria-pressed', String(saved));
  dom.favouriteToggleBtn.setAttribute(
    'aria-label',
    saved ? 'Remove city from favourites' : 'Save city to favourites'
  );
  dom.favouriteBtnLabel.textContent = saved ? 'Saved' : 'Save';
}

function renderSavedItemRow(loc, onRemove) {
  const row = document.createElement('div');
  row.className = 'saved-item';
  if (state.activeLocation && locationKey(state.activeLocation) === locationKey(loc)) {
    row.classList.add('is-current');
  }

  const selectBtn = document.createElement('button');
  selectBtn.type = 'button';
  selectBtn.className = 'saved-item-btn';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'saved-item-name';
  nameSpan.textContent = loc.name;

  const subSpan = document.createElement('span');
  subSpan.className = 'saved-item-sub';
  subSpan.textContent = [loc.region, loc.country].filter(Boolean).join(', ') || 'Saved coordinates';

  selectBtn.append(nameSpan, subSpan);
  selectBtn.addEventListener('click', () => {
    closeMobileSidebar();
    loadWeatherForLocation(loc);
  });

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'saved-remove-btn';
  removeBtn.setAttribute('aria-label', `Remove ${loc.name}`);
  removeBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
    </svg>
  `;
  removeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    onRemove();
  });

  row.append(selectBtn, removeBtn);
  return row;
}

function renderSidebarLists() {
  // Favourites
  dom.favouritesCount.textContent = String(state.favourites.length);
  dom.favouritesList.replaceChildren();
  dom.favouritesEmpty.classList.toggle('is-hidden', state.favourites.length > 0);

  for (const fav of state.favourites) {
    const row = renderSavedItemRow(fav, () => {
      state.favourites = state.favourites.filter((f) => locationKey(f) !== locationKey(fav));
      writeStorage(STORAGE_KEYS.FAVOURITES, JSON.stringify(state.favourites));
      updateFavouriteButton();
      renderSidebarLists();
    });
    dom.favouritesList.appendChild(row);
  }

  // Recent searches
  dom.recentList.replaceChildren();
  dom.recentEmpty.classList.toggle('is-hidden', state.recent.length > 0);
  dom.clearHistoryBtn.classList.toggle('is-hidden', state.recent.length === 0);

  for (const item of state.recent) {
    const row = renderSavedItemRow(item, () => {
      state.recent = state.recent.filter((r) => locationKey(r) !== locationKey(item));
      writeStorage(STORAGE_KEYS.RECENT, JSON.stringify(state.recent));
      renderSidebarLists();
    });
    dom.recentList.appendChild(row);
  }
}

function renderQuickCities() {
  const combined = [];
  const seen = new Set();

  for (const loc of [...state.favourites, ...QUICK_DEFAULT_CITIES]) {
    const key = loc.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(loc);
    }
    if (combined.length >= 6) break;
  }

  dom.quickCitiesStrip.replaceChildren();
  for (const cityObj of combined) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quick-city-btn';
    if (state.activeLocation && locationKey(state.activeLocation) === locationKey(cityObj)) {
      btn.classList.add('is-active');
    }
    btn.textContent = cityObj.name;
    btn.addEventListener('click', () => {
      dom.cityInput.value = cityObj.name;
      updateClearSearchButton();
      closeAutocomplete();
      loadWeatherForLocation(cityObj);
    });
    dom.quickCitiesStrip.appendChild(btn);
  }
}

/* ==========================================================================
   Autocomplete Suggestions (Open-Meteo Geocoding)
   ========================================================================== */

function closeAutocomplete() {
  state.autocompleteItems = [];
  state.highlightedIndex = -1;
  dom.autocompleteList.replaceChildren();
  dom.autocompleteList.classList.add('is-hidden');
  dom.cityInput.setAttribute('aria-expanded', 'false');
}

function renderAutocomplete(results) {
  state.autocompleteItems = results;
  state.highlightedIndex = -1;
  dom.autocompleteList.replaceChildren();

  if (!results.length) {
    closeAutocomplete();
    return;
  }

  results.forEach((loc, idx) => {
    const li = document.createElement('li');
    li.className = 'autocomplete-option';
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    li.dataset.index = String(idx);

    const mainDiv = document.createElement('div');
    mainDiv.className = 'autocomplete-main';

    const citySpan = document.createElement('span');
    citySpan.className = 'autocomplete-city';
    citySpan.textContent = loc.name;

    const regionSpan = document.createElement('span');
    regionSpan.className = 'autocomplete-region';
    regionSpan.textContent = [loc.region, loc.country].filter(Boolean).join(', ');

    mainDiv.append(citySpan, regionSpan);

    const coordsSpan = document.createElement('span');
    coordsSpan.className = 'autocomplete-coords tabular-nums';
    coordsSpan.textContent = `${loc.latitude.toFixed(2)}, ${loc.longitude.toFixed(2)}`;

    li.append(mainDiv, coordsSpan);
    li.addEventListener('mousedown', (event) => {
      // mousedown fires before input blur so selection never gets lost
      event.preventDefault();
      selectAutocompleteItem(loc);
    });

    dom.autocompleteList.appendChild(li);
  });

  dom.autocompleteList.classList.remove('is-hidden');
  dom.cityInput.setAttribute('aria-expanded', 'true');
}

function highlightAutocompleteOption(nextIndex) {
  const options = Array.from(dom.autocompleteList.children);
  if (!options.length) return;

  const clamped = ((nextIndex % options.length) + options.length) % options.length;
  state.highlightedIndex = clamped;

  options.forEach((opt, i) => {
    const active = i === clamped;
    opt.classList.toggle('is-highlighted', active);
    opt.setAttribute('aria-selected', String(active));
  });
}

function selectAutocompleteItem(loc) {
  dom.cityInput.value = loc.name;
  updateClearSearchButton();
  closeAutocomplete();
  loadWeatherForLocation(loc);
}

function scheduleAutocomplete(query) {
  window.clearTimeout(state.autocompleteTimer);

  const trimmed = query.trim();
  if (trimmed.length < 2) {
    if (state.autocompleteAbort) {
      state.autocompleteAbort.abort('cancelled');
    }
    closeAutocomplete();
    return;
  }

  state.autocompleteTimer = window.setTimeout(async () => {
    if (state.autocompleteAbort) {
      state.autocompleteAbort.abort('cancelled');
    }
    const controller = new AbortController();
    state.autocompleteAbort = controller;

    try {
      const results = await geocodeCity(trimmed, {
        limit: 6,
        signal: controller.signal,
        allowEmptyResults: true,
      });
      if (dom.cityInput.value.trim() === trimmed) {
        renderAutocomplete(results);
      }
    } catch (error) {
      if (error instanceof SkycastApiError && error.code === 'ABORTED') {
        return;
      }
      closeAutocomplete();
    }
  }, 260);
}

/* ==========================================================================
   Dashboard DOM Rendering
   ========================================================================== */

function renderDashboard(data) {
  const { location, current, hourly, daily, airQuality } = data;
  const condition = interpretWeatherCode(current.weatherCode, current.isDay);

  // Sync dynamic atmospheric backdrop attributes
  dom.body.setAttribute('data-condition', condition.category);
  dom.body.setAttribute('data-daytime', current.isDay ? 'day' : 'night');

  // Location & Local Date/Time
  const locationParts = [location.name, location.region, location.country].filter(Boolean);
  dom.cityTitle.textContent = locationParts.join(', ');

  const localClock = formatLocalDateTime(location.timezone);
  const latLabel = `${Math.abs(location.latitude).toFixed(2)}°${location.latitude >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(location.longitude).toFixed(2)}°${location.longitude >= 0 ? 'E' : 'W'}`;
  const tzSuffix = location.timezoneAbbr ? ` (${location.timezoneAbbr})` : '';
  dom.cityMeta.textContent = `${localClock}${tzSuffix} · ${latLabel}, ${lonLabel}`;

  // Hero Temperature & Condition
  dom.heroWeatherIcon.innerHTML = getWeatherIconSvg(current.weatherCode, current.isDay, 'hero');
  dom.currentTemp.textContent = convertTemp(current.temperatureC);
  dom.currentTempUnit.textContent = state.unit === 'fahrenheit' ? '°F' : '°C';
  dom.weatherCondition.textContent = condition.label;
  dom.weatherDescription.textContent = condition.description;

  const today = daily[0];
  dom.summaryFeels.textContent = formatTemp(current.feelsLikeC);
  dom.summaryRange.textContent = today
    ? `${formatTemp(today.tempMaxC)} / ${formatTemp(today.tempMinC)}`
    : '--';
  dom.summaryPrecipProb.textContent = today ? `${Math.round(today.precipProbMax)}%` : '--';

  // 6 Telemetry Cards
  dom.metricHumidity.textContent = `${Math.round(current.humidity)}%`;
  dom.metricHumidityNote.textContent = describeHumidity(current.humidity);

  dom.metricWind.textContent = formatWind(current.windSpeedKmh);
  dom.metricWindDir.textContent = `Direction ${getCompassBearing(current.windDirectionDeg)} (${Math.round(current.windDirectionDeg)}°)`;

  dom.metricPressure.textContent = `${Math.round(current.pressureHpa)} hPa`;
  dom.metricPressureNote.textContent = describePressure(current.pressureHpa);

  dom.metricVisibility.textContent = formatVisibility(current.visibilityMeters);
  dom.metricVisibilityNote.textContent = describeVisibility(current.visibilityMeters);

  dom.metricUv.textContent = current.uvIndex.toFixed(1);
  dom.metricUvNote.textContent = describeUv(current.uvIndex);

  dom.metricSunrise.textContent = today ? formatIsoClock(today.sunrise) : '--';
  dom.metricSunset.textContent = today ? `Sunset ${formatIsoClock(today.sunset)}` : 'Sunset —';

  // Hourly Forecast Strip
  dom.hourlyTimezone.textContent = location.timezone.replace(/_/g, ' ');
  dom.hourlyTrack.replaceChildren();
  hourly.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = idx === 0 ? 'hourly-card is-now' : 'hourly-card';
    card.setAttribute('role', 'listitem');

    const timeSpan = document.createElement('span');
    timeSpan.className = 'hourly-time tabular-nums';
    timeSpan.textContent = formatHourLabel(item.time, idx);

    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = getWeatherIconSvg(item.weatherCode, item.isDay, 'compact');

    const tempSpan = document.createElement('span');
    tempSpan.className = 'hourly-temp tabular-nums';
    tempSpan.textContent = formatTemp(item.temperatureC);

    const metaDiv = document.createElement('div');
    metaDiv.className = 'hourly-meta tabular-nums';

    const rainSpan = document.createElement('span');
    rainSpan.className = 'hourly-rain';
    rainSpan.textContent = `${Math.round(item.precipitationProbability)}% rain`;

    const windSpan = document.createElement('span');
    windSpan.textContent = formatWind(item.windSpeedKmh);

    metaDiv.append(rainSpan, windSpan);
    card.append(timeSpan, iconWrap, tempSpan, metaDiv);
    dom.hourlyTrack.appendChild(card);
  });

  // 7-Day Forecast Rows
  const weekMin = Math.min(...daily.map((d) => d.tempMinC));
  const weekMax = Math.max(...daily.map((d) => d.tempMaxC));
  const span = Math.max(weekMax - weekMin, 1);

  dom.dailyList.replaceChildren();
  daily.forEach((day, idx) => {
    const row = document.createElement('div');
    row.className = 'daily-row';
    row.setAttribute('role', 'listitem');

    const dayCol = document.createElement('div');
    dayCol.className = 'daily-day-col';
    const dayName = document.createElement('span');
    dayName.className = 'daily-day';
    dayName.textContent = formatDayLabel(day.date, idx);
    const dayWind = document.createElement('span');
    dayWind.className = 'daily-wind-sub tabular-nums';
    dayWind.textContent = `Wind ${formatWind(day.windMaxKmh)}`;
    dayCol.append(dayName, dayWind);

    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = getWeatherIconSvg(day.weatherCode, true, 'compact');

    const condCol = document.createElement('div');
    condCol.className = 'daily-cond-col';
    const condLabel = document.createElement('span');
    condLabel.className = 'daily-cond-label';
    condLabel.textContent = interpretWeatherCode(day.weatherCode, true).label;
    const rainSub = document.createElement('span');
    rainSub.className = 'daily-rain-sub tabular-nums';
    rainSub.textContent = `${Math.round(day.precipProbMax)}% precip`;
    condCol.append(condLabel, rainSub);

    const tempsWrap = document.createElement('div');
    tempsWrap.className = 'daily-temps';

    const lowSpan = document.createElement('span');
    lowSpan.className = 'daily-low tabular-nums';
    lowSpan.textContent = formatTemp(day.tempMinC);

    const track = document.createElement('div');
    track.className = 'daily-bar-track';
    track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('div');
    fill.className = 'daily-bar-fill';
    const leftPct = ((day.tempMinC - weekMin) / span) * 100;
    const widthPct = Math.max(((day.tempMaxC - day.tempMinC) / span) * 100, 12);
    fill.style.left = `${leftPct.toFixed(1)}%`;
    fill.style.width = `${Math.min(widthPct, 100 - leftPct).toFixed(1)}%`;
    track.appendChild(fill);

    const highSpan = document.createElement('span');
    highSpan.className = 'daily-high tabular-nums';
    highSpan.textContent = formatTemp(day.tempMaxC);

    tempsWrap.append(lowSpan, track, highSpan);
    row.append(dayCol, iconWrap, condCol, tempsWrap);
    dom.dailyList.appendChild(row);
  });

  // Air Quality Intelligence
  if (airQuality && airQuality.usAqi != null) {
    dom.aqiContent.classList.remove('is-hidden');
    dom.aqiUnavailable.classList.add('is-hidden');

    const aqiInfo = classifyUsAqi(airQuality.usAqi);
    dom.aqiObserved.textContent = airQuality.time ? `Observed ${formatIsoClock(airQuality.time)}` : 'Live AQI';
    dom.aqiScore.textContent = String(Math.round(airQuality.usAqi));
    dom.aqiRating.textContent = aqiInfo.label;
    dom.aqiRating.className = `aqi-rating ${aqiInfo.tone}`;
    dom.aqiAdvice.textContent = aqiInfo.advice;

    const clampedPct = Math.min(Math.max((airQuality.usAqi / 250) * 100, 3), 97);
    dom.aqiMeterMarker.style.left = `${clampedPct.toFixed(1)}%`;

    dom.aqiPm25.textContent = airQuality.pm25 != null ? `${airQuality.pm25.toFixed(1)} µg/m³` : '--';
    dom.aqiPm10.textContent = airQuality.pm10 != null ? `${airQuality.pm10.toFixed(1)} µg/m³` : '--';
    dom.aqiO3.textContent = airQuality.ozone != null ? `${Math.round(airQuality.ozone)} µg/m³` : '--';
    dom.aqiNo2.textContent = airQuality.no2 != null ? `${airQuality.no2.toFixed(1)} µg/m³` : '--';
    dom.aqiCo.textContent = airQuality.co != null ? `${Math.round(airQuality.co)} µg/m³` : '--';
    dom.aqiEu.textContent = airQuality.europeanAqi != null ? `${Math.round(airQuality.europeanAqi)} EAQI` : '--';
  } else {
    dom.aqiObserved.textContent = 'Unavailable';
    dom.aqiContent.classList.add('is-hidden');
    dom.aqiUnavailable.classList.remove('is-hidden');
  }

  updateFavouriteButton();
  renderSidebarLists();
  renderQuickCities();
  setReadyState();
}

/* ==========================================================================
   Async Weather Fetching Workflows
   ========================================================================== */

async function loadWeatherForLocation(location) {
  if (state.weatherAbort) {
    state.weatherAbort.abort('cancelled');
  }
  const controller = new AbortController();
  state.weatherAbort = controller;
  state.lastAction = () => loadWeatherForLocation(location);

  setLoadingState(`Fetching live weather and air quality for ${location.name || 'your location'}...`);

  try {
    const data = await fetchCompleteWeather(location, controller.signal);
    state.weatherData = data;
    state.activeLocation = data.location;
    recordRecentLocation(data.location);
    renderDashboard(data);
  } catch (error) {
    if (error instanceof SkycastApiError && error.code === 'ABORTED') {
      return;
    }
    presentError(error);
  }
}

async function searchAndLoadCity(rawQuery) {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  closeAutocomplete();

  if (!query) {
    setErrorState('City name required', 'Please enter a city name (for example, Chennai) to search.');
    dom.cityInput.focus();
    return;
  }

  if (state.weatherAbort) {
    state.weatherAbort.abort('cancelled');
  }
  const controller = new AbortController();
  state.weatherAbort = controller;
  state.lastAction = () => searchAndLoadCity(query);

  setLoadingState(`Resolving coordinates for "${query}" via Open-Meteo Geocoding...`);

  try {
    const matches = await geocodeCity(query, { limit: 5, signal: controller.signal });
    const topCity = matches[0];
    await loadWeatherForLocation(topCity);
  } catch (error) {
    if (error instanceof SkycastApiError && error.code === 'ABORTED') {
      return;
    }
    presentError(error);
  }
}

function requestCurrentGeolocation() {
  if (!('geolocation' in navigator)) {
    setErrorState(
      'Geolocation unsupported',
      'Your browser does not support geolocation. Search for any city by name above.'
    );
    return;
  }

  closeAutocomplete();
  state.lastAction = requestCurrentGeolocation;
  setLoadingState('Waiting for browser location permission...');

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      dom.cityInput.value = '';
      updateClearSearchButton();
      loadWeatherForLocation({
        name: '',
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        timezone: 'auto',
      });
    },
    (geoErr) => {
      let msg = 'Could not detect your location. Please search for a city manually.';
      if (geoErr.code === geoErr.PERMISSION_DENIED) {
        msg = 'Location permission was denied. Allow location access or enter a city name in the search bar.';
      } else if (geoErr.code === geoErr.TIMEOUT) {
        msg = 'Location lookup timed out. Please try again or search by city name.';
      }
      setErrorState('Location unavailable', msg);
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}

function presentError(error) {
  if (error instanceof SkycastApiError) {
    const headings = {
      VALIDATION: 'Invalid search query',
      NOT_FOUND: 'City not found',
      NETWORK: 'Network connection error',
      API: 'Weather service error',
    };
    setErrorState(headings[error.code] || 'Weather lookup error', error.message);
    return;
  }

  setErrorState(
    'Unexpected error',
    'An unexpected problem occurred while loading weather data. Please try again.'
  );
}

function updateClearSearchButton() {
  const hasVal = dom.cityInput.value.trim().length > 0;
  dom.clearSearchBtn.classList.toggle('is-hidden', !hasVal);
}

/* ==========================================================================
   Event Wiring & Bootstrap
   ========================================================================== */

function bindEvents() {
  dom.openSidebarBtn.addEventListener('click', openMobileSidebar);
  dom.closeSidebarBtn.addEventListener('click', closeMobileSidebar);
  dom.sidebarOverlay.addEventListener('click', closeMobileSidebar);

  dom.sidebarLinks.forEach((link) => {
    link.addEventListener('click', () => {
      dom.sidebarLinks.forEach((l) => l.classList.remove('is-active'));
      link.classList.add('is-active');
      closeMobileSidebar();
    });
  });

  dom.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.highlightedIndex >= 0 && state.autocompleteItems[state.highlightedIndex]) {
      selectAutocompleteItem(state.autocompleteItems[state.highlightedIndex]);
      return;
    }
    searchAndLoadCity(dom.cityInput.value);
  });

  dom.cityInput.addEventListener('input', () => {
    updateClearSearchButton();
    scheduleAutocomplete(dom.cityInput.value);
  });

  dom.cityInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      if (state.autocompleteItems.length) {
        event.preventDefault();
        highlightAutocompleteOption(state.highlightedIndex + 1);
      }
    } else if (event.key === 'ArrowUp') {
      if (state.autocompleteItems.length) {
        event.preventDefault();
        highlightAutocompleteOption(state.highlightedIndex - 1);
      }
    } else if (event.key === 'Escape') {
      closeAutocomplete();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (state.highlightedIndex >= 0 && state.autocompleteItems[state.highlightedIndex]) {
        selectAutocompleteItem(state.autocompleteItems[state.highlightedIndex]);
      } else {
        searchAndLoadCity(dom.cityInput.value);
      }
    }
  });

  dom.cityInput.addEventListener('blur', () => {
    window.setTimeout(closeAutocomplete, 160);
  });

  dom.clearSearchBtn.addEventListener('click', () => {
    dom.cityInput.value = '';
    updateClearSearchButton();
    closeAutocomplete();
    dom.cityInput.focus();
  });

  dom.locateBtn.addEventListener('click', requestCurrentGeolocation);

  dom.favouriteToggleBtn.addEventListener('click', () => {
    if (state.activeLocation) {
      toggleFavourite(state.activeLocation);
    }
  });

  dom.refreshBtn.addEventListener('click', () => {
    if (state.activeLocation && !state.isFetchingWeather) {
      loadWeatherForLocation(state.activeLocation);
    }
  });

  dom.clearHistoryBtn.addEventListener('click', clearRecentHistory);

  dom.unitCBtn.addEventListener('click', () => applyUnit('celsius'));
  dom.unitFBtn.addEventListener('click', () => applyUnit('fahrenheit'));
  dom.themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  dom.retryBtn.addEventListener('click', () => {
    if (typeof state.lastAction === 'function') {
      state.lastAction();
    } else {
      loadWeatherForLocation(QUICK_DEFAULT_CITIES[0]);
    }
  });

  dom.fallbackCityBtn.addEventListener('click', () => {
    dom.cityInput.value = 'Chennai';
    updateClearSearchButton();
    loadWeatherForLocation(QUICK_DEFAULT_CITIES[0]);
  });
}

function init() {
  applyTheme(state.theme);
  applyUnit(state.unit);
  renderSidebarLists();
  renderQuickCities();
  bindEvents();

  const savedLast = readStorageJson(STORAGE_KEYS.LAST_LOCATION, null);
  const initialLocation =
    savedLast && typeof savedLast.latitude === 'number' && typeof savedLast.longitude === 'number'
      ? savedLast
      : QUICK_DEFAULT_CITIES[0];

  dom.cityInput.value = initialLocation.name || 'Chennai';
  updateClearSearchButton();
  loadWeatherForLocation(initialLocation);
}

init();

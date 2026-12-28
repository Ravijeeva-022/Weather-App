const GEOCODE_API = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_API = 'https://api.open-meteo.com/v1/forecast';
const REVERSE_GEOCODE_API = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

const STORAGE_KEYS = {
  unit: 'atmosphere_unit',
  recent: 'atmosphere_recent_cities',
};

const DEFAULT_CITY = {
  name: 'New York',
  admin1: 'New York',
  country: 'United States',
  country_code: 'US',
  latitude: 40.7128,
  longitude: -74.006,
};

const state = {
  unit: localStorage.getItem(STORAGE_KEYS.unit) === 'f' ? 'f' : 'c',
  currentCity: null,
  weatherData: null,
  recentCities: loadRecentCities(),
  suggestions: [],
  activeSuggestionIndex: -1,
};

// DOM references
const el = {
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  suggestions: document.getElementById('suggestions'),
  locateBtn: document.getElementById('locate-btn'),
  unitButtons: document.querySelectorAll('.unit-btn'),
  recentBar: document.getElementById('recent-bar'),
  errorBanner: document.getElementById('error-banner'),
  errorText: document.getElementById('error-text'),
  loadingView: document.getElementById('loading-view'),
  liveView: document.getElementById('live-view'),

  cityName: document.getElementById('city-name'),
  countryBadge: document.getElementById('country-badge'),
  localTime: document.getElementById('local-time'),
  heroIcon: document.getElementById('hero-icon'),
  currentTemp: document.getElementById('current-temp'),
  tempUnitLabel: document.getElementById('temp-unit-label'),
  conditionText: document.getElementById('condition-text'),
  feelsLike: document.getElementById('feels-like'),
  highLow: document.getElementById('high-low'),
  sunriseTime: document.getElementById('sunrise-time'),
  sunsetTime: document.getElementById('sunset-time'),
  precipChance: document.getElementById('precip-chance'),

  metricHumidity: document.getElementById('metric-humidity'),
  metricHumidityNote: document.getElementById('metric-humidity-note'),
  metricWind: document.getElementById('metric-wind'),
  metricWindDir: document.getElementById('metric-wind-dir'),
  metricUv: document.getElementById('metric-uv'),
  metricUvNote: document.getElementById('metric-uv-note'),
  metricPressure: document.getElementById('metric-pressure'),

  hourlyList: document.getElementById('hourly-list'),
  dailyList: document.getElementById('daily-list'),
  lastUpdated: document.getElementById('last-updated'),
};

// WMO weather code dictionary
function getWeatherInfo(code, isDay = 1) {
  const day = Boolean(isDay);
  const map = {
    0: { label: 'Clear sky', icon: day ? 'sun' : 'moon', theme: day ? 'clear-day' : 'clear-night' },
    1: { label: 'Mainly clear', icon: day ? 'sun' : 'moon', theme: day ? 'clear-day' : 'clear-night' },
    2: { label: 'Partly cloudy', icon: day ? 'partly-day' : 'partly-night', theme: day ? 'cloudy-day' : 'cloudy-night' },
    3: { label: 'Overcast', icon: 'cloud', theme: day ? 'cloudy-day' : 'cloudy-night' },
    45: { label: 'Fog', icon: 'fog', theme: 'fog' },
    48: { label: 'Rime fog', icon: 'fog', theme: 'fog' },
    51: { label: 'Light drizzle', icon: 'drizzle', theme: 'rain' },
    53: { label: 'Moderate drizzle', icon: 'drizzle', theme: 'rain' },
    55: { label: 'Dense drizzle', icon: 'rain', theme: 'rain' },
    56: { label: 'Freezing drizzle', icon: 'rain', theme: 'rain' },
    57: { label: 'Heavy freezing drizzle', icon: 'rain', theme: 'rain' },
    61: { label: 'Slight rain', icon: 'rain', theme: 'rain' },
    63: { label: 'Moderate rain', icon: 'rain', theme: 'rain' },
    65: { label: 'Heavy rain', icon: 'rain-heavy', theme: 'rain' },
    66: { label: 'Freezing rain', icon: 'rain', theme: 'rain' },
    67: { label: 'Heavy freezing rain', icon: 'rain-heavy', theme: 'rain' },
    71: { label: 'Light snow', icon: 'snow', theme: 'snow' },
    73: { label: 'Moderate snow', icon: 'snow', theme: 'snow' },
    75: { label: 'Heavy snow', icon: 'snow', theme: 'snow' },
    77: { label: 'Snow grains', icon: 'snow', theme: 'snow' },
    80: { label: 'Light showers', icon: 'rain', theme: 'rain' },
    81: { label: 'Moderate showers', icon: 'rain', theme: 'rain' },
    82: { label: 'Violent showers', icon: 'rain-heavy', theme: 'rain' },
    85: { label: 'Snow showers', icon: 'snow', theme: 'snow' },
    86: { label: 'Heavy snow showers', icon: 'snow', theme: 'snow' },
    95: { label: 'Thunderstorm', icon: 'storm', theme: 'storm' },
    96: { label: 'Storm with hail', icon: 'storm', theme: 'storm' },
    99: { label: 'Severe hail storm', icon: 'storm', theme: 'storm' },
  };
  return map[code] || { label: 'Unknown', icon: 'cloud', theme: day ? 'cloudy-day' : 'cloudy-night' };
}

function getWeatherSVG(type) {
  const icons = {
    sun: `<svg viewBox="0 0 64 64" fill="none">
      <circle cx="32" cy="32" r="14" fill="#FBBF24"/>
      <g stroke="#FCD34D" stroke-width="3.5" stroke-linecap="round">
        <line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/>
        <line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/>
        <line x1="13.6" y1="13.6" x2="17.9" y2="17.9"/><line x1="46.1" y1="46.1" x2="50.4" y2="50.4"/>
        <line x1="50.4" y1="13.6" x2="46.1" y2="17.9"/><line x1="17.9" y1="46.1" x2="13.6" y2="50.4"/>
      </g>
    </svg>`,
    moon: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M40.5 14a18 18 0 1 0 11 32.3A15 15 0 0 1 40.5 14Z" fill="#E0E7FF"/>
      <circle cx="48" cy="18" r="2" fill="#C7D2FE"/>
      <circle cx="42" cy="10" r="1.4" fill="#C7D2FE"/>
    </svg>`,
    'partly-day': `<svg viewBox="0 0 64 64" fill="none">
      <circle cx="24" cy="24" r="10" fill="#FBBF24"/>
      <g stroke="#FCD34D" stroke-width="2.8" stroke-linecap="round">
        <line x1="24" y1="8" x2="24" y2="11"/><line x1="8" y1="24" x2="11" y2="24"/>
        <line x1="12.7" y1="12.7" x2="14.8" y2="14.8"/><line x1="35.3" y1="12.7" x2="33.2" y2="14.8"/>
      </g>
      <path d="M22 48h25a9 9 0 0 0 1.4-17.9A12 12 0 0 0 25 27.2 10.5 10.5 0 0 0 22 48Z" fill="#F1F5F9"/>
    </svg>`,
    'partly-night': `<svg viewBox="0 0 64 64" fill="none">
      <path d="M26 12a11 11 0 1 0 7 19.5A9 9 0 0 1 26 12Z" fill="#C7D2FE"/>
      <path d="M21 48h26a9 9 0 0 0 1.3-17.9A12 12 0 0 0 25 27.2 10.5 10.5 0 0 0 21 48Z" fill="#CBD5E1"/>
    </svg>`,
    cloud: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M18 46h29a10 10 0 0 0 1.5-19.9A13.5 13.5 0 0 0 22.5 23 11.5 11.5 0 0 0 18 46Z" fill="#E2E8F0"/>
    </svg>`,
    fog: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M18 36h29a9 9 0 0 0 1.2-17.9A12 12 0 0 0 25 16 10 10 0 0 0 18 36Z" fill="#CBD5E1"/>
      <g stroke="#E2E8F0" stroke-width="3.5" stroke-linecap="round">
        <line x1="14" y1="43" x2="50" y2="43"/>
        <line x1="19" y1="50" x2="45" y2="50"/>
      </g>
    </svg>`,
    drizzle: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M18 38h29a9.5 9.5 0 0 0 1.4-18.9A12.5 12.5 0 0 0 24 16.5 10.5 10.5 0 0 0 18 38Z" fill="#CBD5E1"/>
      <g stroke="#7DD3FC" stroke-width="3" stroke-linecap="round">
        <line x1="24" y1="45" x2="22" y2="50"/><line x1="34" y1="45" x2="32" y2="50"/><line x1="44" y1="45" x2="42" y2="50"/>
      </g>
    </svg>`,
    rain: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M18 37h29a9.5 9.5 0 0 0 1.4-18.9A12.5 12.5 0 0 0 24 15.5 10.5 10.5 0 0 0 18 37Z" fill="#CBD5E1"/>
      <g stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round">
        <line x1="22" y1="43" x2="18" y2="53"/><line x1="33" y1="43" x2="29" y2="53"/><line x1="44" y1="43" x2="40" y2="53"/>
      </g>
    </svg>`,
    'rain-heavy': `<svg viewBox="0 0 64 64" fill="none">
      <path d="M17 36h30a9.5 9.5 0 0 0 1.4-18.9A12.5 12.5 0 0 0 24 14.5 10.5 10.5 0 0 0 17 36Z" fill="#94A3B8"/>
      <g stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round">
        <line x1="20" y1="41" x2="15" y2="54"/><line x1="29" y1="41" x2="24" y2="54"/>
        <line x1="38" y1="41" x2="33" y2="54"/><line x1="47" y1="41" x2="42" y2="54"/>
      </g>
    </svg>`,
    snow: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M18 37h29a9.5 9.5 0 0 0 1.4-18.9A12.5 12.5 0 0 0 24 15.5 10.5 10.5 0 0 0 18 37Z" fill="#E2E8F0"/>
      <g fill="#E0F2FE">
        <circle cx="22" cy="46" r="2.6"/><circle cx="32" cy="51" r="2.6"/><circle cx="42" cy="46" r="2.6"/>
        <circle cx="27" cy="42" r="1.8"/><circle cx="37" cy="42" r="1.8"/>
      </g>
    </svg>`,
    storm: `<svg viewBox="0 0 64 64" fill="none">
      <path d="M17 36h30a9.5 9.5 0 0 0 1.4-18.9A12.5 12.5 0 0 0 24 14.5 10.5 10.5 0 0 0 17 36Z" fill="#94A3B8"/>
      <path d="M35 37 26 49h7l-2 9 11-13h-7l2-8Z" fill="#FDE047"/>
    </svg>`,
  };
  return icons[type] || icons.cloud;
}

// Formatting helpers
function formatTemp(celsius) {
  if (state.unit === 'f') {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
}

function formatWind(kmh) {
  if (state.unit === 'f') {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

function degToCompass(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function describeHumidity(h) {
  if (h < 30) return 'Dry air';
  if (h < 60) return 'Comfortable';
  if (h < 80) return 'Humid';
  return 'Very humid';
}

function describeUV(uv) {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

function formatClockFromISO(isoString) {
  if (!isoString || !isoString.includes('T')) return '—';
  const [hStr, mStr] = isoString.split('T')[1].split(':');
  let h = Number(hStr);
  const m = mStr.slice(0, 2);
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

function formatHourLabel(isoString) {
  const h = Number(isoString.split('T')[1].slice(0, 2));
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12} ${suffix}`;
}

function formatFullDate(isoString) {
  const [datePart, timePart] = isoString.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return `${formattedDate} · ${formatClockFromISO(`${datePart}T${timePart}`)}`;
}

function formatDayName(dateStr, index) {
  if (index === 0) return 'Today';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  return dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

// Local storage helpers
function loadRecentCities() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.recent);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentCity(city) {
  const key = `${city.name.toLowerCase()}|${(city.country_code || city.country || '').toLowerCase()}`;
  const filtered = state.recentCities.filter(
    (c) => `${c.name.toLowerCase()}|${(c.country_code || c.country || '').toLowerCase()}` !== key
  );
  state.recentCities = [city, ...filtered].slice(0, 6);
  localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(state.recentCities));
  renderRecentBar();
}

function removeRecentCity(index) {
  state.recentCities.splice(index, 1);
  localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(state.recentCities));
  renderRecentBar();
}

// UI state helpers
function showError(message) {
  el.errorText.textContent = message;
  el.errorBanner.classList.remove('hidden');
}

function clearError() {
  el.errorBanner.classList.add('hidden');
}

function setLoading(isLoading) {
  el.loadingView.classList.toggle('hidden', !isLoading);
  if (isLoading) {
    el.liveView.classList.add('hidden');
  }
}

function hideSuggestions() {
  el.suggestions.classList.add('hidden');
  el.suggestions.innerHTML = '';
  el.searchInput.setAttribute('aria-expanded', 'false');
  state.suggestions = [];
  state.activeSuggestionIndex = -1;
}

// API calls
async function searchCities(query) {
  const url = `${GEOCODE_API}?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('City lookup failed. Please try again.');
  const data = await res.json();
  return data.results || [];
}

async function fetchWeather(city) {
  const params = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    timezone: 'auto',
    forecast_days: '7',
  });

  const res = await fetch(`${FORECAST_API}?${params.toString()}`);
  if (!res.ok) throw new Error('Weather service is temporarily unavailable.');
  return res.json();
}

async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(`${REVERSE_GEOCODE_API}?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    if (!res.ok) throw new Error('Reverse geocode unavailable');
    const data = await res.json();
    return {
      name: data.city || data.locality || data.principalSubdivision || 'Current Location',
      admin1: data.principalSubdivision || '',
      country: data.countryName || '',
      country_code: data.countryCode || '',
      latitude: lat,
      longitude: lon,
    };
  } catch {
    return {
      name: 'Current Location',
      admin1: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      country: '',
      country_code: '',
      latitude: lat,
      longitude: lon,
    };
  }
}

async function loadCityWeather(city, { saveRecent = true } = {}) {
  clearError();
  hideSuggestions();
  setLoading(true);
  try {
    const data = await fetchWeather(city);
    state.currentCity = city;
    state.weatherData = data;
    if (saveRecent) saveRecentCity(city);
    renderWeather();
    el.liveView.classList.remove('hidden');
  } catch (err) {
    showError(err.message || 'Could not load weather data. Check your connection and try again.');
    if (state.weatherData) {
      el.liveView.classList.remove('hidden');
    }
  } finally {
    setLoading(false);
  }
}

// Rendering
function renderRecentBar() {
  if (!state.recentCities.length) {
    el.recentBar.classList.add('hidden');
    el.recentBar.innerHTML = '';
    return;
  }

  el.recentBar.classList.remove('hidden');
  el.recentBar.innerHTML = '';

  state.recentCities.forEach((city, idx) => {
    const isCurrent =
      state.currentCity &&
      Math.abs(state.currentCity.latitude - city.latitude) < 0.01 &&
      Math.abs(state.currentCity.longitude - city.longitude) < 0.01;

    const chip = document.createElement('div');
    chip.className = `recent-chip${isCurrent ? ' current' : ''}`;

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'recent-chip-btn';
    selectBtn.textContent = city.name;
    selectBtn.addEventListener('click', () => loadCityWeather(city, { saveRecent: true }));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'recent-remove';
    removeBtn.setAttribute('aria-label', `Remove ${city.name}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeRecentCity(idx);
    });

    chip.append(selectBtn, removeBtn);
    el.recentBar.appendChild(chip);
  });
}

function renderSuggestions(results) {
  state.suggestions = results;
  state.activeSuggestionIndex = -1;

  if (!results.length) {
    hideSuggestions();
    return;
  }

  el.suggestions.innerHTML = '';
  results.forEach((city, idx) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-item';
    btn.setAttribute('role', 'option');
    btn.dataset.index = String(idx);

    const nameSpan = document.createElement('span');
    nameSpan.textContent = city.name;

    const metaParts = [city.admin1, city.country].filter(Boolean);
    const metaSpan = document.createElement('span');
    metaSpan.className = 'suggestion-meta';
    metaSpan.textContent = metaParts.join(', ');

    btn.append(nameSpan, metaSpan);
    btn.addEventListener('click', () => {
      el.searchInput.value = '';
      loadCityWeather(city);
    });

    li.appendChild(btn);
    el.suggestions.appendChild(li);
  });

  el.suggestions.classList.remove('hidden');
  el.searchInput.setAttribute('aria-expanded', 'true');
}

function renderWeather() {
  const city = state.currentCity;
  const data = state.weatherData;
  if (!city || !data) return;

  const current = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(current.weather_code, current.is_day);

  // Update theme class
  document.body.className = `theme-${info.theme}`;

  // Hero card
  el.cityName.textContent = city.name;
  el.countryBadge.textContent = city.country_code || city.country || 'LIVE';
  el.countryBadge.classList.toggle('hidden', !(city.country_code || city.country));
  el.localTime.textContent = formatFullDate(current.time);
  el.heroIcon.innerHTML = getWeatherSVG(info.icon);

  const unitLabel = state.unit === 'f' ? '°F' : '°C';
  el.currentTemp.textContent = formatTemp(current.temperature_2m);
  el.tempUnitLabel.textContent = unitLabel;
  el.conditionText.textContent = info.label;
  el.feelsLike.textContent = `Feels like ${formatTemp(current.apparent_temperature)}°`;
  el.highLow.textContent = `H: ${formatTemp(daily.temperature_2m_max[0])}°  ·  L: ${formatTemp(daily.temperature_2m_min[0])}°`;

  el.sunriseTime.textContent = formatClockFromISO(daily.sunrise[0]);
  el.sunsetTime.textContent = formatClockFromISO(daily.sunset[0]);
  const todayRain = daily.precipitation_probability_max?.[0];
  el.precipChance.textContent = todayRain != null ? `${todayRain}%` : '—';

  // Highlights
  const humidity = Math.round(current.relative_humidity_2m);
  el.metricHumidity.textContent = `${humidity}%`;
  el.metricHumidityNote.textContent = describeHumidity(humidity);

  el.metricWind.textContent = formatWind(current.wind_speed_10m);
  el.metricWindDir.textContent = `From ${degToCompass(current.wind_direction_10m)} (${Math.round(current.wind_direction_10m)}°)`;

  const uv = daily.uv_index_max?.[0] ?? 0;
  el.metricUv.textContent = uv.toFixed(1);
  el.metricUvNote.textContent = describeUV(uv);

  el.metricPressure.textContent = `${Math.round(current.surface_pressure)} hPa`;

  // Hourly forecast (next 24 hours relative to city's local time)
  const currentHourKey = `${current.time.slice(0, 13)}:00`;
  let startIdx = data.hourly.time.findIndex((t) => t >= currentHourKey);
  if (startIdx < 0) startIdx = 0;

  el.hourlyList.innerHTML = '';
  for (let i = startIdx; i < Math.min(startIdx + 24, data.hourly.time.length); i++) {
    const t = data.hourly.time[i];
    const hInfo = getWeatherInfo(data.hourly.weather_code[i], data.hourly.is_day[i]);
    const rainProb = data.hourly.precipitation_probability?.[i] ?? 0;
    const isNow = i === startIdx;

    const item = document.createElement('div');
    item.className = `hour-item${isNow ? ' now' : ''}`;
    item.setAttribute('role', 'listitem');
    item.innerHTML = `
      <span class="hour-time">${isNow ? 'Now' : formatHourLabel(t)}</span>
      <div class="hour-icon" aria-hidden="true">${getWeatherSVG(hInfo.icon)}</div>
      <span class="hour-temp">${formatTemp(data.hourly.temperature_2m[i])}°</span>
      <span class="hour-rain">${rainProb >= 15 ? `${rainProb}%` : ''}</span>
    `;
    el.hourlyList.appendChild(item);
  }

  // 7-day forecast
  const weekMin = Math.min(...daily.temperature_2m_min);
  const weekMax = Math.max(...daily.temperature_2m_max);
  const range = Math.max(weekMax - weekMin, 1);

  el.dailyList.innerHTML = '';
  daily.time.forEach((dateStr, i) => {
    const dMin = daily.temperature_2m_min[i];
    const dMax = daily.temperature_2m_max[i];
    const dInfo = getWeatherInfo(daily.weather_code[i], 1);
    const rainProb = daily.precipitation_probability_max?.[i] ?? 0;

    const leftPct = ((dMin - weekMin) / range) * 100;
    const widthPct = Math.max(((dMax - dMin) / range) * 100, 8);

    const row = document.createElement('div');
    row.className = 'day-row';
    row.setAttribute('role', 'listitem');
    row.innerHTML = `
      <span class="day-name">${formatDayName(dateStr, i)}</span>
      <div class="day-icon" title="${dInfo.label}" aria-label="${dInfo.label}">${getWeatherSVG(dInfo.icon)}</div>
      <span class="day-rain">${rainProb >= 15 ? `💧 ${rainProb}%` : ''}</span>
      <div class="temp-bar-track" aria-hidden="true">
        <div class="temp-bar-fill" style="left: ${leftPct.toFixed(1)}%; width: ${widthPct.toFixed(1)}%;"></div>
      </div>
      <div class="day-temps">
        <span class="day-low">${formatTemp(dMin)}°</span>
        <span class="day-high">${formatTemp(dMax)}°</span>
      </div>
    `;
    el.dailyList.appendChild(row);
  });

  // Update footer timestamp
  el.lastUpdated.textContent = new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  renderRecentBar();
}

function updateUnitUI() {
  el.unitButtons.forEach((btn) => {
    const active = btn.dataset.unit === state.unit;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

// Event listeners
let searchTimer = null;
el.searchInput.addEventListener('input', () => {
  const query = el.searchInput.value.trim();
  clearTimeout(searchTimer);

  if (query.length < 2) {
    hideSuggestions();
    return;
  }

  searchTimer = setTimeout(async () => {
    try {
      const results = await searchCities(query);
      if (el.searchInput.value.trim() === query) {
        renderSuggestions(results);
      }
    } catch {
      hideSuggestions();
    }
  }, 240);
});

el.searchInput.addEventListener('keydown', (e) => {
  const items = el.suggestions.querySelectorAll('.suggestion-item');
  if (!items.length || el.suggestions.classList.contains('hidden')) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    state.activeSuggestionIndex = (state.activeSuggestionIndex + 1) % items.length;
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    state.activeSuggestionIndex =
      (state.activeSuggestionIndex - 1 + items.length) % items.length;
  } else if (e.key === 'Escape') {
    hideSuggestions();
    return;
  } else {
    return;
  }

  items.forEach((btn, idx) => {
    btn.classList.toggle('active', idx === state.activeSuggestionIndex);
  });
});

el.searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state.activeSuggestionIndex >= 0 && state.suggestions[state.activeSuggestionIndex]) {
    const chosen = state.suggestions[state.activeSuggestionIndex];
    el.searchInput.value = '';
    loadCityWeather(chosen);
    return;
  }

  const query = el.searchInput.value.trim();
  if (!query) return;

  clearError();
  try {
    const results = await searchCities(query);
    if (!results.length) {
      hideSuggestions();
      showError(`No city found matching "${query}". Try checking the spelling.`);
      return;
    }
    el.searchInput.value = '';
    loadCityWeather(results[0]);
  } catch (err) {
    showError(err.message || 'Search failed. Please try again.');
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrapper')) {
    hideSuggestions();
  }
});

el.unitButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextUnit = btn.dataset.unit;
    if (nextUnit === state.unit) return;
    state.unit = nextUnit;
    localStorage.setItem(STORAGE_KEYS.unit, nextUnit);
    updateUnitUI();
    renderWeather();
  });
});

el.locateBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }

  clearError();
  el.locateBtn.classList.add('loading');
  el.locateBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const city = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        await loadCityWeather(city);
      } finally {
        el.locateBtn.classList.remove('loading');
        el.locateBtn.disabled = false;
      }
    },
    (err) => {
      el.locateBtn.classList.remove('loading');
      el.locateBtn.disabled = false;
      if (err.code === err.PERMISSION_DENIED) {
        showError('Location access was denied. Search for a city manually instead.');
      } else {
        showError('Unable to determine your location. Please try searching for a city.');
      }
    },
    { timeout: 10000 }
  );
});

// Initialize app
updateUnitUI();
renderRecentBar();
const initialCity = state.recentCities[0] || DEFAULT_CITY;
loadCityWeather(initialCity, { saveRecent: state.recentCities.length === 0 });

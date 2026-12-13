/**
 * SKYCAST — Open-Meteo RESTful API Client
 * Integrates Geocoding, Weather Forecast, and Air Quality APIs using Fetch + async/await.
 */

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REQUEST_TIMEOUT_MS = 12000;

export class SkycastApiError extends Error {
  /**
   * @param {string} message
   * @param {'VALIDATION' | 'NOT_FOUND' | 'NETWORK' | 'API' | 'ABORTED'} code
   */
  constructor(message, code) {
    super(message);
    this.name = 'SkycastApiError';
    this.code = code;
  }
}

/**
 * Execute a GET JSON request with timeout and external abort signal support.
 * @param {string} url
 * @param {AbortSignal} [externalSignal]
 * @returns {Promise<any>}
 */
async function fetchJson(url, externalSignal) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new SkycastApiError(
      'No internet connection detected. Please reconnect and try again.',
      'NETWORK'
    );
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort('timeout'), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort('cancelled');
  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timeoutId);
      throw new SkycastApiError('Request superseded by a newer query.', 'ABORTED');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new SkycastApiError(
        `Open-Meteo returned HTTP ${response.status}. Please try again shortly.`,
        'API'
      );
    }

    const payload = await response.json();
    if (payload && payload.error) {
      throw new SkycastApiError(
        payload.reason || 'The weather API rejected this request.',
        'API'
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof SkycastApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      if (controller.signal.reason === 'cancelled') {
        throw new SkycastApiError('Request superseded by a newer query.', 'ABORTED');
      }
      throw new SkycastApiError(
        'The request timed out while contacting Open-Meteo. Please try again.',
        'NETWORK'
      );
    }
    throw new SkycastApiError(
      'Unable to reach Open-Meteo services. Check your network connection and retry.',
      'NETWORK'
    );
  } finally {
    window.clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Search cities by name using the Open-Meteo Geocoding API.
 * @param {string} query
 * @param {{ limit?: number, signal?: AbortSignal, allowEmptyResults?: boolean }} [options]
 */
export async function geocodeCity(query, options = {}) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  const limit = options.limit ?? 6;

  if (!trimmed) {
    throw new SkycastApiError('Please enter a city name to search.', 'VALIDATION');
  }
  if (trimmed.length < 2) {
    throw new SkycastApiError('Enter at least 2 characters to search for a city.', 'VALIDATION');
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: String(limit),
    language: 'en',
    format: 'json',
  });

  const data = await fetchJson(`${GEOCODING_URL}?${params.toString()}`, options.signal);

  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    if (options.allowEmptyResults) {
      return [];
    }
    throw new SkycastApiError(
      `No city matched "${trimmed}". Verify the spelling or try a nearby major city.`,
      'NOT_FOUND'
    );
  }

  return data.results.map((item) => ({
    id: item.id,
    name: item.name,
    region: item.admin1 || '',
    country: item.country || '',
    countryCode: item.country_code || '',
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
    timezone: item.timezone || 'auto',
  }));
}

/**
 * Fetch Weather Forecast and Air Quality concurrently for a resolved location.
 * Uses Promise.allSettled for Air Quality so weather always renders even if AQI is absent.
 *
 * @param {{
 *   name?: string,
 *   region?: string,
 *   country?: string,
 *   latitude: number,
 *   longitude: number,
 *   timezone?: string
 * }} location
 * @param {AbortSignal} [signal]
 */
export async function fetchCompleteWeather(location, signal) {
  if (
    !location ||
    typeof location.latitude !== 'number' ||
    typeof location.longitude !== 'number' ||
    Number.isNaN(location.latitude) ||
    Number.isNaN(location.longitude)
  ) {
    throw new SkycastApiError('Invalid geographic coordinates provided.', 'VALIDATION');
  }

  const lat = location.latitude.toFixed(4);
  const lon = location.longitude.toFixed(4);

  const weatherParams = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'visibility',
    ].join(','),
    hourly: [
      'temperature_2m',
      'weather_code',
      'precipitation_probability',
      'wind_speed_10m',
      'uv_index',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
  });

  const airQualityParams = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'us_aqi',
      'european_aqi',
      'pm10',
      'pm2_5',
      'nitrogen_dioxide',
      'ozone',
      'carbon_monoxide',
    ].join(','),
    timezone: 'auto',
  });

  const [weatherResult, airQualityResult] = await Promise.allSettled([
    fetchJson(`${FORECAST_URL}?${weatherParams.toString()}`, signal),
    fetchJson(`${AIR_QUALITY_URL}?${airQualityParams.toString()}`, signal),
  ]);

  if (weatherResult.status === 'rejected') {
    throw weatherResult.reason;
  }

  const wxPayload = weatherResult.value;
  if (!wxPayload || !wxPayload.current || !wxPayload.hourly || !wxPayload.daily) {
    throw new SkycastApiError(
      'Open-Meteo returned an incomplete forecast payload.',
      'API'
    );
  }

  const currentRaw = wxPayload.current;
  const hourlyRaw = wxPayload.hourly;
  const dailyRaw = wxPayload.daily;

  const hourlyTimes = Array.isArray(hourlyRaw.time) ? hourlyRaw.time : [];
  const currentHourPrefix = typeof currentRaw.time === 'string' ? currentRaw.time.slice(0, 13) : '';
  let startIndex = hourlyTimes.findIndex((t) => t.slice(0, 13) >= currentHourPrefix);
  if (startIndex < 0) startIndex = 0;

  const currentUvIndex = Number(hourlyRaw.uv_index?.[startIndex] ?? dailyRaw.uv_index_max?.[0] ?? 0);

  const hourly = [];
  const hourCount = Math.min(startIndex + 24, hourlyTimes.length);
  for (let i = startIndex; i < hourCount; i++) {
    hourly.push({
      time: hourlyTimes[i],
      temperatureC: Number(hourlyRaw.temperature_2m?.[i] ?? currentRaw.temperature_2m),
      weatherCode: Number(hourlyRaw.weather_code?.[i] ?? currentRaw.weather_code),
      precipitationProbability: Number(hourlyRaw.precipitation_probability?.[i] ?? 0),
      windSpeedKmh: Number(hourlyRaw.wind_speed_10m?.[i] ?? currentRaw.wind_speed_10m),
      isDay: Number(hourlyRaw.is_day?.[i] ?? 1) === 1,
    });
  }

  const dailyTimes = Array.isArray(dailyRaw.time) ? dailyRaw.time : [];
  const daily = dailyTimes.map((dateStr, idx) => ({
    date: dateStr,
    weatherCode: Number(dailyRaw.weather_code?.[idx] ?? 0),
    tempMaxC: Number(dailyRaw.temperature_2m_max?.[idx] ?? 0),
    tempMinC: Number(dailyRaw.temperature_2m_min?.[idx] ?? 0),
    sunrise: dailyRaw.sunrise?.[idx] || '',
    sunset: dailyRaw.sunset?.[idx] || '',
    uvIndexMax: Number(dailyRaw.uv_index_max?.[idx] ?? 0),
    precipProbMax: Number(dailyRaw.precipitation_probability_max?.[idx] ?? 0),
    windMaxKmh: Number(dailyRaw.wind_speed_10m_max?.[idx] ?? 0),
  }));

  let airQuality = null;
  if (airQualityResult.status === 'fulfilled' && airQualityResult.value?.current) {
    const aq = airQualityResult.value.current;
    airQuality = {
      time: aq.time || '',
      usAqi: aq.us_aqi != null ? Number(aq.us_aqi) : null,
      europeanAqi: aq.european_aqi != null ? Number(aq.european_aqi) : null,
      pm25: aq.pm2_5 != null ? Number(aq.pm2_5) : null,
      pm10: aq.pm10 != null ? Number(aq.pm10) : null,
      ozone: aq.ozone != null ? Number(aq.ozone) : null,
      no2: aq.nitrogen_dioxide != null ? Number(aq.nitrogen_dioxide) : null,
      co: aq.carbon_monoxide != null ? Number(aq.carbon_monoxide) : null,
    };
  }

  const resolvedTimezone = wxPayload.timezone || location.timezone || 'UTC';
  const fallbackCity = resolvedTimezone.includes('/')
    ? resolvedTimezone.split('/').pop().replace(/_/g, ' ')
    : resolvedTimezone;

  return {
    location: {
      name: location.name || fallbackCity || 'Current Location',
      region: location.region || '',
      country: location.country || '',
      latitude: Number(wxPayload.latitude ?? location.latitude),
      longitude: Number(wxPayload.longitude ?? location.longitude),
      timezone: resolvedTimezone,
      timezoneAbbr: wxPayload.timezone_abbreviation || '',
    },
    current: {
      time: currentRaw.time,
      temperatureC: Number(currentRaw.temperature_2m),
      feelsLikeC: Number(currentRaw.apparent_temperature),
      humidity: Number(currentRaw.relative_humidity_2m),
      isDay: Number(currentRaw.is_day) === 1,
      precipitationMm: Number(currentRaw.precipitation ?? 0),
      weatherCode: Number(currentRaw.weather_code ?? 0),
      cloudCover: Number(currentRaw.cloud_cover ?? 0),
      pressureHpa: Number(currentRaw.surface_pressure ?? 0),
      windSpeedKmh: Number(currentRaw.wind_speed_10m ?? 0),
      windDirectionDeg: Number(currentRaw.wind_direction_10m ?? 0),
      visibilityMeters: Number(currentRaw.visibility ?? 0),
      uvIndex: currentUvIndex,
    },
    hourly,
    daily,
    airQuality,
  };
}

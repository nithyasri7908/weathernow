/**
 * SKYCAST — Weather Code Interpreter, Animated SVG Icons & Meteorological Helpers
 */

/**
 * Interpret Open-Meteo WMO weather codes (0-99).
 * @param {number} code
 * @param {boolean} [isDay=true]
 */
export function interpretWeatherCode(code, isDay = true) {
  switch (code) {
    case 0:
      return {
        label: isDay ? 'Clear Sky' : 'Clear Night',
        description: isDay
          ? 'Unobstructed sunshine with crisp visibility.'
          : 'Clear, calm night skies after dusk.',
        category: 'clear',
      };
    case 1:
      return {
        label: 'Mainly Clear',
        description: isDay
          ? 'Bright daylight with minimal high-altitude cloud cover.'
          : 'Mostly clear night skies with sparse cloud wisps.',
        category: 'partly-cloudy',
      };
    case 2:
      return {
        label: 'Partly Cloudy',
        description: 'Alternating clear sky intervals and scattered clouds.',
        category: 'partly-cloudy',
      };
    case 3:
      return {
        label: 'Overcast',
        description: 'Widespread cloud deck diffusing ambient light.',
        category: 'cloudy',
      };
    case 45:
    case 48:
      return {
        label: code === 48 ? 'Rime Fog' : 'Foggy',
        description: 'Suspended surface mist lowering horizontal visibility.',
        category: 'fog',
      };
    case 51:
    case 53:
    case 55:
      return {
        label: code === 55 ? 'Dense Drizzle' : code === 53 ? 'Moderate Drizzle' : 'Light Drizzle',
        description: 'Fine, steady droplets drifting through humid air.',
        category: 'rain',
      };
    case 56:
    case 57:
      return {
        label: 'Freezing Drizzle',
        description: 'Supercooled mist droplets creating slick surfaces.',
        category: 'rain',
      };
    case 61:
    case 63:
    case 65:
      return {
        label: code === 65 ? 'Heavy Rain' : code === 63 ? 'Moderate Rain' : 'Light Rain',
        description:
          code === 65
            ? 'Sustained heavy rainfall across the local basin.'
            : 'Continuous rainfall reducing surface visibility.',
        category: 'rain',
      };
    case 66:
    case 67:
      return {
        label: 'Freezing Rain',
        description: 'Cold rain freezing rapidly upon surface contact.',
        category: 'rain',
      };
    case 71:
    case 73:
    case 75:
      return {
        label: code === 75 ? 'Heavy Snowfall' : code === 73 ? 'Moderate Snowfall' : 'Light Snowfall',
        description: 'Crystalline snowfall accumulating under freezing air.',
        category: 'snow',
      };
    case 77:
      return {
        label: 'Snow Grains',
        description: 'Fine opaque ice particles falling from low stratus clouds.',
        category: 'snow',
      };
    case 80:
    case 81:
    case 82:
      return {
        label: code === 82 ? 'Violent Showers' : code === 81 ? 'Moderate Showers' : 'Rain Showers',
        description: 'Passing convective showers with brief clearing.',
        category: 'rain',
      };
    case 85:
    case 86:
      return {
        label: code === 86 ? 'Heavy Snow Showers' : 'Snow Showers',
        description: 'Intermittent bursts of convective snowfall.',
        category: 'snow',
      };
    case 95:
      return {
        label: 'Thunderstorm',
        description: 'Active convective storm cell with lightning and rainfall.',
        category: 'thunder',
      };
    case 96:
    case 99:
      return {
        label: 'Thunderstorm & Hail',
        description: 'Severe thunderstorm producing lightning and hailstones.',
        category: 'thunder',
      };
    default:
      return {
        label: 'Variable Sky',
        description: 'Changing local atmospheric conditions.',
        category: 'cloudy',
      };
  }
}

/**
 * Render an animated inline SVG icon matching the weather condition and day/night phase.
 * @param {number} code
 * @param {boolean} [isDay=true]
 * @param {'hero' | 'compact'} [variant='hero']
 * @returns {string}
 */
export function getWeatherIconSvg(code, isDay = true, variant = 'hero') {
  const { category } = interpretWeatherCode(code, isDay);
  const cls = variant === 'hero' ? 'wx-svg-hero' : 'wx-svg-compact';

  if (category === 'clear') {
    if (isDay) {
      return `
        <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <circle class="wx-sun-halo" cx="40" cy="40" r="24" fill="var(--wx-sun-glow)" />
          <g class="wx-sun-rays" stroke="var(--wx-sun)" stroke-width="3" stroke-linecap="round">
            <line x1="40" y1="8" x2="40" y2="14" />
            <line x1="40" y1="66" x2="40" y2="72" />
            <line x1="8" y1="40" x2="14" y2="40" />
            <line x1="66" y1="40" x2="72" y2="40" />
            <line x1="17.37" y1="17.37" x2="21.62" y2="21.62" />
            <line x1="58.38" y1="58.38" x2="62.63" y2="62.63" />
            <line x1="62.63" y1="17.37" x2="58.38" y2="21.62" />
            <line x1="21.62" y1="58.38" x2="17.37" y2="62.63" />
          </g>
          <circle cx="40" cy="40" r="15" fill="var(--wx-sun)" />
        </svg>
      `;
    }
    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle class="wx-moon-halo" cx="40" cy="40" r="24" fill="var(--wx-moon-glow)" />
        <path
          d="M49.5 47.5A16 16 0 0 1 32.5 23a16.5 16.5 0 1 0 24.5 19.8 15.9 15.9 0 0 1-7.5 4.7Z"
          fill="var(--wx-moon)"
        />
        <circle class="wx-star" cx="56" cy="22" r="2" fill="var(--wx-moon)" />
        <circle class="wx-star wx-star-2" cx="22" cy="24" r="1.5" fill="var(--wx-moon)" />
      </svg>
    `;
  }

  if (category === 'partly-cloudy') {
    const orb = isDay
      ? `<circle cx="30" cy="30" r="11" fill="var(--wx-sun)" />`
      : `<path d="M35 34a10.5 10.5 0 0 1-11-16 11 11 0 1 0 16.5 13 10.4 10.4 0 0 1-5.5 3Z" fill="var(--wx-moon)" />`;

    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        ${orb}
        <path
          class="wx-cloud-drift"
          d="M27 56h30a11 11 0 0 0 1.4-21.9A15 15 0 0 0 29.5 31a12.5 12.5 0 0 0-2.5 25Z"
          fill="var(--wx-cloud-front)"
          stroke="var(--wx-cloud-stroke)"
          stroke-width="2"
        />
      </svg>
    `;
  }

  if (category === 'cloudy') {
    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path
          class="wx-cloud-back"
          d="M32 45h28a9 9 0 0 0 1.1-17.9A12.5 12.5 0 0 0 37 24a10.5 10.5 0 0 0-5 21Z"
          fill="var(--wx-cloud-back)"
        />
        <path
          class="wx-cloud-drift"
          d="M22 57h34a11 11 0 0 0 1.5-21.9A15 15 0 0 0 28.5 32 12.5 12.5 0 0 0 22 57Z"
          fill="var(--wx-cloud-front)"
          stroke="var(--wx-cloud-stroke)"
          stroke-width="2"
        />
      </svg>
    `;
  }

  if (category === 'fog') {
    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path
          d="M23 44h33a10 10 0 0 0 1.2-19.9A13.5 13.5 0 0 0 31 21.5 11.5 11.5 0 0 0 23 44Z"
          fill="var(--wx-cloud-front)"
          stroke="var(--wx-cloud-stroke)"
          stroke-width="2"
        />
        <g stroke="var(--wx-fog-line)" stroke-width="3" stroke-linecap="round">
          <line class="wx-fog-1" x1="18" y1="52" x2="62" y2="52" />
          <line class="wx-fog-2" x1="24" y1="59" x2="56" y2="59" />
          <line class="wx-fog-3" x1="20" y1="66" x2="52" y2="66" />
        </g>
      </svg>
    `;
  }

  if (category === 'rain') {
    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path
          class="wx-cloud-drift"
          d="M22 47h34a10.5 10.5 0 0 0 1.4-20.9A14.5 14.5 0 0 0 29 23.5 12 12 0 0 0 22 47Z"
          fill="var(--wx-cloud-front)"
          stroke="var(--wx-cloud-stroke)"
          stroke-width="2"
        />
        <g stroke="var(--wx-rain)" stroke-width="2.8" stroke-linecap="round">
          <line class="wx-drop" x1="29" y1="53" x2="26" y2="63" />
          <line class="wx-drop wx-drop-2" x1="40" y1="53" x2="37" y2="65" />
          <line class="wx-drop wx-drop-3" x1="51" y1="53" x2="48" y2="63" />
        </g>
      </svg>
    `;
  }

  if (category === 'snow') {
    return `
      <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path
          class="wx-cloud-drift"
          d="M22 46h34a10.5 10.5 0 0 0 1.4-20.9A14.5 14.5 0 0 0 29 22.5 12 12 0 0 0 22 46Z"
          fill="var(--wx-cloud-front)"
          stroke="var(--wx-cloud-stroke)"
          stroke-width="2"
        />
        <g fill="var(--wx-snow)">
          <circle class="wx-flake" cx="28" cy="56" r="2.6" />
          <circle class="wx-flake wx-flake-2" cx="40" cy="60" r="2.8" />
          <circle class="wx-flake wx-flake-3" cx="52" cy="55" r="2.6" />
        </g>
      </svg>
    `;
  }

  return `
    <svg class="${cls}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <path
        class="wx-cloud-drift"
        d="M21 45h36a10.5 10.5 0 0 0 1.4-20.9A14.5 14.5 0 0 0 30 21.5 12 12 0 0 0 21 45Z"
        fill="var(--wx-cloud-storm)"
        stroke="var(--wx-cloud-stroke)"
        stroke-width="2"
      />
      <polygon
        class="wx-bolt"
        points="42,46 33,59 40,59 37,71 49,55 41,55"
        fill="var(--wx-sun)"
      />
      <line class="wx-drop" x1="27" y1="52" x2="24" y2="62" stroke="var(--wx-rain)" stroke-width="2.5" stroke-linecap="round" />
      <line class="wx-drop wx-drop-3" x1="53" y1="52" x2="50" y2="62" stroke="var(--wx-rain)" stroke-width="2.5" stroke-linecap="round" />
    </svg>
  `;
}

export function getCompassBearing(degrees) {
  if (typeof degrees !== 'number' || Number.isNaN(degrees)) return '—';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function classifyUsAqi(aqi) {
  if (aqi == null || Number.isNaN(aqi)) {
    return { label: 'Unavailable', tone: 'is-moderate', advice: 'Air quality index is currently unavailable.' };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      tone: 'is-good',
      advice: 'Air quality is clean with minimal health risk for outdoor activities.',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      tone: 'is-moderate',
      advice: 'Acceptable air quality; unusually sensitive individuals should pace prolonged outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive Groups',
      tone: 'is-moderate',
      advice: 'Sensitive groups may experience mild respiratory irritation outdoors.',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      tone: 'is-poor',
      advice: 'Consider reducing prolonged or intense outdoor physical activity.',
    };
  }
  return {
    label: 'Very Unhealthy',
    tone: 'is-poor',
    advice: 'Air quality is significantly degraded; limit outdoor exposure.',
  };
}

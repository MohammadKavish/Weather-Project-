// script.js (Open-Meteo, no API key required)
const form = document.getElementById('searchForm');
const input = document.getElementById('q');
const locationEl = document.querySelector('[data-location]');
const tempEl = document.querySelector('[data-temp]');
const condSpan = document.querySelector('[data-condition]');
const timeEl = document.getElementById('time');

const WEATHER_CODES = {
  0: 'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',
  45:'Fog',48:'Depositing rime fog',51:'Light drizzle',53:'Moderate drizzle',
  55:'Dense drizzle',56:'Light freezing drizzle',57:'Dense freezing drizzle',
  61:'Slight rain',63:'Moderate rain',65:'Heavy rain',66:'Light freezing rain',67:'Heavy freezing rain',
  71:'Slight snow',73:'Moderate snow',75:'Heavy snow',77:'Snow grains',
  80:'Slight rain showers',81:'Moderate rain showers',82:'Violent rain showers',
  85:'Slight snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with slight hail',99:'Thunderstorm with heavy hail'
};

async function fetchGeo(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Geocoding failed');
  const data = await res.json();
  if(!data.results || data.results.length === 0) throw new Error('Location not found');
  const r = data.results[0];
  return { lat: r.latitude, lon: r.longitude, name: r.name, country: r.country, timezone: r.timezone || 'UTC' };
}

async function fetchWeather(lat, lon, timezone='UTC') {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=${encodeURIComponent(timezone)}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Weather fetch failed');
  const data = await res.json();
  return data.current_weather || null;
}

function updateUIFromWeatherObj(locationLabel, weatherObj) {
  if(!weatherObj) return;
  locationEl.textContent = locationLabel;
  tempEl.innerHTML = `${Math.round(weatherObj.temperature)}<span class="unit">°C</span>`;

  const code = weatherObj.weathercode;
  condSpan.textContent = WEATHER_CODES[code] || 'Unknown';

  // weatherObj.time is ISO string (in requested timezone)
  timeEl.dateTime = weatherObj.time;
  timeEl.textContent = new Date(weatherObj.time).toLocaleString(undefined, {
    hour:'numeric', minute:'2-digit', hour12:true,
    weekday:'short', day:'2-digit', month:'short', year:'numeric'
  }).replace(',', ' ·');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = input.value.trim();
  if(!city) return;

  locationEl.textContent = 'Searching...';
  condSpan.textContent = '—';

  try {
    const geo = await fetchGeo(city);
    const cw = await fetchWeather(geo.lat, geo.lon, geo.timezone);
    if(!cw) throw new Error('No weather data');
    const label = `${geo.name}${geo.country ? ', ' + geo.country : ''}`;
    updateUIFromWeatherObj(label, cw);
  } catch (err) {
    console.error(err);
    locationEl.textContent = 'Not found';
    condSpan.textContent = '—';
    timeEl.textContent = '';
    tempEl.innerHTML = `--<span class="unit">°C</span>`;
  } finally {
    input.blur();
  }
});

// Load default city on page load
window.addEventListener('DOMContentLoaded', async () => {
  try {
    // default city: Delhi
    const geo = await fetchGeo('Delhi');
    const cw = await fetchWeather(geo.lat, geo.lon, geo.timezone);
    updateUIFromWeatherObj(`${geo.name}${geo.country ? ', ' + geo.country : ''}`, cw);
  } catch (e) {
    // ignore; UI will show placeholders
  }
});

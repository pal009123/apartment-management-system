const axios = require("axios");
const logger = require("../utils/logger");

const OPEN_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const OPEN_METEO_GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";
const OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast";

const WEATHER_CODE_LABELS = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Depositing rime fog",
  51: "Light drizzle",
  61: "Light rain",
  63: "Moderate rain",
  65: "Heavy rain",
  80: "Rain showers",
  95: "Thunderstorm"
};

/**
 * Fetches live weather for the apartment complex.
 * Uses OpenWeatherMap when OPEN_WEATHER_API_KEY is configured, and gracefully
 * falls back to Open-Meteo so the widget works without requiring a paid key.
 */
async function getWeather(city = process.env.DEFAULT_CITY || "Bengaluru") {
  const apiKey = process.env.OPEN_WEATHER_API_KEY;

  if (apiKey) {
    try {
      const response = await axios.get(OPEN_WEATHER_URL, {
        params: {
          q: city,
          APPID: apiKey,
          units: "metric"
        },
        timeout: 5000
      });

      const data = response.data;
      return {
        provider: "OpenWeatherMap",
        city: data.name || city,
        country: data.sys?.country || "",
        temperatureC: Math.round(data.main?.temp ?? 0),
        feelsLikeC: Math.round(data.main?.feels_like ?? 0),
        humidity: data.main?.humidity ?? 0,
        windSpeedKmh: Math.round((data.wind?.speed ?? 0) * 3.6),
        condition: data.weather?.[0]?.main || "Clear",
        description: data.weather?.[0]?.description || "clear sky",
        fetchedAt: new Date().toISOString()
      };
    } catch (err) {
      logger.warn("OpenWeatherMap request failed, falling back to Open-Meteo", {
        city,
        error: err.message
      });
    }
  }

  try {
    const geoRes = await axios.get(OPEN_METEO_GEOCODE, {
      params: { name: city, count: 1, language: "en", format: "json" },
      timeout: 5000
    });

    const place = geoRes.data?.results?.[0];
    if (!place) {
      const error = new Error(`City "${city}" not found`);
      error.status = 404;
      throw error;
    }

    const forecastRes = await axios.get(OPEN_METEO_FORECAST, {
      params: {
        latitude: place.latitude,
        longitude: place.longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m"
      },
      timeout: 5000
    });

    const current = forecastRes.data?.current || {};
    const code = current.weather_code ?? 0;

    return {
      provider: "Open-Meteo",
      city: place.name,
      country: place.country_code || "",
      temperatureC: Math.round(current.temperature_2m ?? 0),
      feelsLikeC: Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0),
      humidity: current.relative_humidity_2m ?? 0,
      windSpeedKmh: Math.round(current.wind_speed_10m ?? 0),
      condition: WEATHER_CODE_LABELS[code] || "Clear",
      description: (WEATHER_CODE_LABELS[code] || "Clear").toLowerCase(),
      fetchedAt: new Date().toISOString()
    };
  } catch (err) {
    if (err.status) throw err;
    const error = new Error("Weather service is currently unavailable");
    error.status = 502;
    error.cause = err;
    throw error;
  }
}

module.exports = { getWeather };

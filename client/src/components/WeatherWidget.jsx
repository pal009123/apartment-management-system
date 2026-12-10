import { CloudSun, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { getComplexWeather } from "../api/weather";

export default function WeatherWidget() {
  const [city, setCity] = useState("Bengaluru");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);

  async function fetchWeather(targetCity = city) {
    setLoading(true);
    try {
      const data = await getComplexWeather(targetCity);
      setWeather(data.weather);
    } catch {
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather("Bengaluru");
  }, []);

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: "0.65rem" }}>
        <div className="row-gap">
          <CloudSun size={20} color="#0f4c81" />
          <strong>Complex Weather</strong>
        </div>
        {weather?.provider && (
          <span className="badge badge-info">{weather.provider}</span>
        )}
      </div>

      <form
        className="row-gap"
        style={{ marginBottom: "0.75rem" }}
        onSubmit={(e) => {
          e.preventDefault();
          fetchWeather(city);
        }}
      >
        <input
          className="input"
          style={{ flex: 1 }}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City name..."
        />
        <button className="btn btn-secondary btn-sm" type="submit" disabled={loading}>
          <RefreshCw size={14} />
        </button>
      </form>

      {weather ? (
        <div className="row-between">
          <div>
            <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>
              {weather.temperatureC}°C
            </div>
            <div className="muted" style={{ textTransform: "capitalize" }}>
              {weather.city} • {weather.description}
            </div>
          </div>
          <div style={{ textAlign: "right" }} className="muted">
            <div>Humidity: {weather.humidity}%</div>
            <div>Wind: {weather.windSpeedKmh} km/h</div>
          </div>
        </div>
      ) : (
        <div className="muted">Weather data unavailable right now.</div>
      )}
    </div>
  );
}

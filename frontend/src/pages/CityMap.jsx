import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  MapPin,
  RefreshCw,
  Search,
  AlertCircle,
  Volume2,
  Accessibility,
} from "lucide-react";

import api from "../services/api";
import "leaflet/dist/leaflet.css";
import "./CityMap.css";

const defaultCenter = [20.5937, 78.9629];

const createIcon = (type) => {
  const color = type === "accessibility" ? "#2563eb" : "#9333ea";

  return L.divIcon({
    className: "custom-map-marker",
    html: `<div style="
      background:${color};
      width:34px;
      height:34px;
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 3px 10px #0003;
    "><span style="
      display:block;
      transform:rotate(45deg);
      color:white;
      text-align:center;
      line-height:28px;
      font-size:15px;
    ">●</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
};

function FitMapBounds({ reports }) {
  const map = useMap();

  useEffect(() => {
    if (reports.length === 0) return;

    const validReports = reports.filter(
      (report) =>
        report.location?.coordinates?.length === 2 &&
        report.location.coordinates.every(Number.isFinite)
    );

    if (validReports.length === 0) return;

    const positions = validReports.map((report) => [
      report.location.coordinates[1],
      report.location.coordinates[0],
    ]);

    if (positions.length === 1) {
      map.setView(positions[0], 13);
    } else {
      map.fitBounds(positions, { padding: [50, 50], maxZoom: 14 });
    }
  }, [reports, map]);

  return null;
}

function CityMap() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reports");
      setReports(response.data.reports || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesType =
        typeFilter === "all" || report.type === typeFilter;

      const matchesStatus =
        statusFilter === "all" || report.status === statusFilter;

      const matchesSearch =
        `${report.title} ${report.description}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [reports, typeFilter, statusFilter, search]);

  const validReports = filteredReports.filter(
    (report) =>
      report.location?.coordinates?.length === 2 &&
      report.location.coordinates.every(Number.isFinite)
  );

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="city-map-page">
      <div className="city-map-heading">
        <div>
          <span className="page-eyebrow">COMMUNITY OVERVIEW</span>
          <h1>City Map</h1>
          <p>
            Explore accessibility barriers and noise reports
            submitted by the community.
          </p>
        </div>

        <button
          className="map-refresh-btn"
          onClick={fetchReports}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh Map
        </button>
      </div>

      <div className="map-summary">
        <div className="map-summary-card">
          <div className="map-summary-icon blue">
            <MapPin size={21} />
          </div>
          <div>
            <strong>{reports.length}</strong>
            <span>Total Reports</span>
          </div>
        </div>

        <div className="map-summary-card">
          <div className="map-summary-icon blue">
            <Accessibility size={21} />
          </div>
          <div>
            <strong>
              {reports.filter((r) => r.type === "accessibility").length}
            </strong>
            <span>Accessibility</span>
          </div>
        </div>

        <div className="map-summary-card">
          <div className="map-summary-icon purple">
            <Volume2 size={21} />
          </div>
          <div>
            <strong>
              {reports.filter((r) => r.type === "noise").length}
            </strong>
            <span>Noise Reports</span>
          </div>
        </div>
      </div>

      <div className="map-filter-panel">
        <div className="map-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All Report Types</option>
          <option value="accessibility">Accessibility</option>
          <option value="noise">Noise</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="assigned">Assigned</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {error && (
        <div className="map-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="map-card">
        <div className="map-card-header">
          <div>
            <h2>Community Report Locations</h2>
            <p>
              Showing {validReports.length} of {filteredReports.length} reports
              with valid map coordinates.
            </p>
          </div>

          <div className="map-legend">
            <span>
              <i className="legend-dot accessibility-dot"></i>
              Accessibility
            </span>
            <span>
              <i className="legend-dot noise-dot"></i>
              Noise
            </span>
          </div>
        </div>

        <div className="map-canvas">
          {loading ? (
            <div className="map-loading">Loading community map...</div>
          ) : (
            <MapContainer
              center={defaultCenter}
              zoom={5}
              scrollWheelZoom={true}
              className="leaflet-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <FitMapBounds reports={validReports} />

              {validReports.map((report) => {
                const [longitude, latitude] =
                  report.location.coordinates;

                return (
                  <Marker
                    key={report._id}
                    position={[latitude, longitude]}
                    icon={createIcon(report.type)}
                  >
                    <Popup>
                      <div className="map-popup">
                        <span className={`popup-type ${report.type}`}>
                          {report.type}
                        </span>

                        <h3>{report.title}</h3>

                        <p>
                          {report.description || "No description provided."}
                        </p>

                        <div className="popup-status">
                          Status: <strong>{report.status}</strong>
                        </div>

                        <small>
                          Reported: {formatDate(report.createdAt)}
                        </small>

                        {report.media?.[0] && (
                          <a
                            href={report.media[0]}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View Evidence
                          </a>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          )}
        </div>

        {!loading && validReports.length === 0 && (
          <div className="map-empty">
            <MapPin size={25} />
            <strong>No mapped reports found</strong>
            <span>
              Reports need valid location coordinates to appear on the map.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default CityMap;
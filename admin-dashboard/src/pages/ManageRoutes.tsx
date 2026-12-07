import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  Marker, 
  Popup, 
  Polyline, 
  useMapEvents,
  useMap
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Sidebar from '../components/Sidebar';
import { db } from '../firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import './ManageRoutes.css';

// Fixed Final Destination: NMAMIT College, Nitte
const NMAMIT_DESTINATION = {
  id: 'dest-nmamit-nitte',
  name: '🎓 NMAMIT College, Nitte (Destination)',
  latitude: 13.1830,
  longitude: 74.9339,
  isDestination: true,
};

// Default Preset Stops (Mangalore to NMAMIT Nitte)
const DEFAULT_PRESET_STOPS = [
  { id: 'stop-1', name: 'Mangalore (Pumpwell)', latitude: 12.8732, longitude: 74.8458 },
  { id: 'stop-2', name: 'Kuntikana', latitude: 12.9056, longitude: 74.8482 },
  { id: 'stop-3', name: 'Surathkal (NITK)', latitude: 13.0089, longitude: 74.7933 },
  { id: 'stop-4', name: 'Mulki', latitude: 13.0934, longitude: 74.7946 },
  { id: 'stop-5', name: 'Padubidri', latitude: 13.1362, longitude: 74.7972 },
  { id: 'stop-6', name: 'Belman', latitude: 13.1818, longitude: 74.8872 },
];

interface StopPoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isDestination?: boolean;
}

interface SavedRoute {
  id: string;
  name: string;
  stops: StopPoint[];
  roadGeometry: [number, number][];
  totalDistanceKm: number;
  estimatedDurationMin: number;
  startPoint: string;
  endPoint: string;
  createdAt?: any;
}

// Map Click Listener Component
const MapClickHandler: React.FC<{ onAddStop: (lat: number, lng: number) => void }> = ({ onAddStop }) => {
  useMapEvents({
    click: (e) => {
      onAddStop(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

// Fit Bounds Helper
const RouteBoundsFitter: React.FC<{ points: [number, number][] }> = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 1) {
      try {
        const bounds = L.latLngBounds(points);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      } catch (e) {
        // Ignore bounds errors if points invalid
      }
    }
  }, [points, map]);
  return null;
};

const ManageRoutes: React.FC = () => {
  const [routeName, setRouteName] = useState('Mangalore to NMAMIT Nitte Route');
  const [stops, setStops] = useState<StopPoint[]>(DEFAULT_PRESET_STOPS);
  const [roadGeometry, setRoadGeometry] = useState<[number, number][]>([]);
  const [totalDistanceKm, setTotalDistanceKm] = useState<number>(0);
  const [estimatedDurationMin, setEstimatedDurationMin] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [activeRouteId, setActiveRouteId] = useState<string>('ROUTE-01');
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [mapLayer, setMapLayer] = useState<'roadmap' | 'satellite'>('roadmap');

  // Load existing routes from Firestore
  const fetchSavedRoutes = async () => {
    try {
      const snap = await getDocs(collection(db, 'routes'));
      const list: SavedRoute[] = [];
      snap.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() } as SavedRoute);
      });
      setSavedRoutes(list);
    } catch (err) {
      console.warn('Could not fetch routes from Firestore:', err);
    }
  };

  useEffect(() => {
    fetchSavedRoutes();
  }, []);

  // Analyze Route using OSRM Real Road Engine
  const analyzeRoute = useCallback(async (currentStops: StopPoint[]) => {
    // Sequence: all pinned stops in order -> fixed NMAMIT College, Nitte destination
    const allWaypoints = [...currentStops, NMAMIT_DESTINATION];
    if (allWaypoints.length < 2) {
      setRoadGeometry([]);
      setTotalDistanceKm(0);
      setEstimatedDurationMin(0);
      return;
    }

    setIsAnalyzing(true);
    try {
      // Coordinates format for OSRM: lng,lat;lng,lat
      const coordString = allWaypoints
        .map(p => `${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`)
        .join(';');

      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`
      );
      const data = await response.json();

      if (data && data.routes && data.routes.length > 0) {
        const routeData = data.routes[0];
        // Convert [lng, lat] back to [lat, lng] for Leaflet
        const polyCoords: [number, number][] = routeData.geometry.coordinates.map(
          (c: [number, number]) => [c[1], c[0]]
        );
        setRoadGeometry(polyCoords);
        setTotalDistanceKm(parseFloat((routeData.distance / 1000).toFixed(1)));
        setEstimatedDurationMin(Math.round(routeData.duration / 60));
      } else {
        // Fallback straight line if OSRM doesn't return
        setRoadGeometry(allWaypoints.map(p => [p.latitude, p.longitude]));
      }
    } catch (err) {
      console.warn('OSM road calculation error:', err);
      // Fallback straight lines
      setRoadGeometry(allWaypoints.map(p => [p.latitude, p.longitude]));
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  // Re-run road analysis whenever stops change
  useEffect(() => {
    analyzeRoute(stops);
  }, [stops, analyzeRoute]);

  // Click on map to add a new stop
  const handleAddStop = (lat: number, lng: number) => {
    const newStopNumber = stops.length + 1;
    const newStop: StopPoint = {
      id: `stop-${Date.now()}`,
      name: `Stop ${newStopNumber}`,
      latitude: lat,
      longitude: lng,
    };
    setStops(prev => [...prev, newStop]);
  };

  // Drag marker to adjust stop location
  const handleStopDrag = (index: number, newLatLng: L.LatLng) => {
    setStops(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        latitude: newLatLng.lat,
        longitude: newLatLng.lng,
      };
      return updated;
    });
  };

  // Rename a stop
  const handleRenameStop = (index: number, newName: string) => {
    setStops(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], name: newName };
      return updated;
    });
  };

  // Delete a stop
  const handleDeleteStop = (index: number) => {
    setStops(prev => prev.filter((_, idx) => idx !== index));
  };

  // Move stop up/down
  const handleMoveStop = (index: number, direction: 'up' | 'down') => {
    setStops(prev => {
      const updated = [...prev];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= updated.length) return prev;
      const temp = updated[index];
      updated[index] = updated[targetIdx];
      updated[targetIdx] = temp;
      return updated;
    });
  };

  // Reset to default presets
  const handleLoadDefaultNitteRoute = () => {
    setRouteName('Mangalore to NMAMIT Nitte Route');
    setStops(DEFAULT_PRESET_STOPS);
  };

  // Clear all intermediate stops
  const handleClearStops = () => {
    setStops([]);
    setRoadGeometry([]);
    setTotalDistanceKm(0);
    setEstimatedDurationMin(0);
  };

  // Save & Publish route to Firestore
  const handleSaveRoute = async () => {
    if (!routeName.trim()) {
      alert('Please enter a route name.');
      return;
    }
    if (stops.length === 0) {
      alert('Please pin at least 1 stop on the map leading to NMAMIT College.');
      return;
    }

    setSaveStatus('Saving & Publishing...');
    try {
      const routeId = activeRouteId || `ROUTE-${Date.now()}`;
      const payload: SavedRoute = {
        id: routeId,
        name: routeName.trim(),
        startPoint: stops[0]?.name || 'Origin',
        endPoint: 'NMAMIT College, Nitte',
        stops: [...stops, NMAMIT_DESTINATION],
        roadGeometry: roadGeometry,
        totalDistanceKm,
        estimatedDurationMin,
        createdAt: serverTimestamp(),
      };

      // 1. Save to Firestore routes collection
      await setDoc(doc(db, 'routes', routeId), payload, { merge: true });

      // 2. Also link route to active college bus BUS-05 in Firestore
      await setDoc(doc(db, 'buses', 'BUS-05'), {
        routeId,
        routeName: routeName.trim(),
        destination: 'NMAMIT College, Nitte',
        totalStops: stops.length + 1,
        lastRouteUpdate: new Date().toISOString(),
      }, { merge: true });

      setSaveStatus('✅ Route Saved & Published Live!');
      fetchSavedRoutes();
      setTimeout(() => setSaveStatus(''), 4000);
    } catch (err: any) {
      console.error('Error saving route:', err);
      setSaveStatus('❌ Save failed: ' + (err.message || 'Unknown error'));
      setTimeout(() => setSaveStatus(''), 5000);
    }
  };

  // Load a saved route onto the map
  const handleLoadSavedRoute = (route: SavedRoute) => {
    setActiveRouteId(route.id);
    setRouteName(route.name);
    // Filter out the destination if present in saved list
    const filtered = (route.stops || []).filter(s => !s.isDestination && s.id !== NMAMIT_DESTINATION.id);
    setStops(filtered);
    if (route.roadGeometry && route.roadGeometry.length > 0) {
      setRoadGeometry(route.roadGeometry);
      setTotalDistanceKm(route.totalDistanceKm || 0);
      setEstimatedDurationMin(route.estimatedDurationMin || 0);
    }
  };

  // Delete saved route
  const handleDeleteSavedRoute = async (id: string) => {
    if (window.confirm('Delete this route from database?')) {
      try {
        await deleteDoc(doc(db, 'routes', id));
        fetchSavedRoutes();
      } catch (err) {
        console.error('Error deleting route:', err);
      }
    }
  };

  // Create custom Leaflet markers
  const createStopIcon = (num: number, isStart: boolean) => {
    return L.divIcon({
      className: 'custom-stop-icon',
      html: `<div class="stop-pin ${isStart ? 'start-pin' : ''}">${isStart ? '🚩' : num}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  };

  const destinationIcon = useMemo(() => {
    return L.divIcon({
      className: 'custom-dest-icon',
      html: `<div class="destination-pin">🎓</div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });
  }, []);

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <div className="routes-manager-container">
          {/* Header */}
          <div className="route-header-bar">
            <div>
              <h1 className="page-title">Route Manager & Map Planner</h1>
              <p style={{ color: '#64748B', fontSize: '14px', marginTop: '2px' }}>
                Click on the Google Map to pin stops. The road engine automatically calculates the turn-by-turn route to NMAMIT College, Nitte.
              </p>
            </div>
            {saveStatus && (
              <div style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: saveStatus.includes('✅') ? '#dcfce7' : '#fee2e2',
                color: saveStatus.includes('✅') ? '#166534' : '#991b1b',
                fontWeight: 700,
                fontSize: '13px'
              }}>
                {saveStatus}
              </div>
            )}
          </div>

          {/* Main Grid: Left Controls + Right Map */}
          <div className="route-planner-grid">
            {/* Left Controls Panel */}
            <div className="panel-card">
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1E293B', marginBottom: '12px' }}>
                Route Details
              </h3>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                  Route Name
                </label>
                <input
                  type="text"
                  value={routeName}
                  onChange={e => setRouteName(e.target.value)}
                  placeholder="e.g. Mangalore ➔ NMAMIT Route"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#1E293B',
                    marginTop: '4px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Stop Sequence List */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                  Route Stops ({stops.length} Intermediate + Final Dest)
                </span>
                <span style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 600 }}>
                  Click map to pin
                </span>
              </div>

              <div className="stops-scroll-area">
                {stops.length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                    📍 No intermediate stops added yet.<br />
                    Click anywhere on the map to add pickup stops!
                  </div>
                )}

                {stops.map((stop, index) => (
                  <div key={stop.id} className="stop-card-item">
                    <div className="stop-card-left">
                      <div className={`stop-badge-num ${index === 0 ? 'stop-badge-start' : ''}`}>
                        {index === 0 ? '1' : index + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <input
                          type="text"
                          value={stop.name}
                          onChange={e => handleRenameStop(index, e.target.value)}
                          className="stop-name-input"
                          title="Click to rename stop"
                        />
                        <div className="stop-coords-sub">
                          {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                        </div>
                      </div>
                    </div>

                    <div className="stop-actions-right">
                      {index > 0 && (
                        <button
                          type="button"
                          className="btn-icon-sm"
                          onClick={() => handleMoveStop(index, 'up')}
                          title="Move Up"
                        >
                          ▲
                        </button>
                      )}
                      {index < stops.length - 1 && (
                        <button
                          type="button"
                          className="btn-icon-sm"
                          onClick={() => handleMoveStop(index, 'down')}
                          title="Move Down"
                        >
                          ▼
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-icon-sm btn-icon-danger"
                        onClick={() => handleDeleteStop(index)}
                        title="Delete Stop"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}

                {/* Fixed Destination Card */}
                <div className="stop-card-item fixed-dest">
                  <div className="stop-card-left">
                    <div className="stop-badge-num stop-badge-dest">
                      🎓
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '13px', color: '#B91C1C' }}>
                        NMAMIT College, Nitte
                      </div>
                      <div className="stop-coords-sub">
                        13.1830, 74.9339 • <span style={{ color: '#EF4444', fontWeight: 700 }}>FIXED END POINT</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="button-row">
                <button
                  type="button"
                  className="btn-action-outline"
                  onClick={handleLoadDefaultNitteRoute}
                  title="Load standard preset route stops"
                >
                  ↺ Default Nitte Stops
                </button>
                <button
                  type="button"
                  className="btn-action-outline"
                  onClick={handleClearStops}
                  title="Clear all intermediate stops"
                >
                  ✕ Clear Stops
                </button>
              </div>

              <button
                type="button"
                className="btn-save-route"
                onClick={handleSaveRoute}
              >
                💾 Save & Publish Route Live
              </button>
            </div>

            {/* Right Map Canvas */}
            <div className="map-wrapper">
              {/* Floating Help Banner */}
              <div className="map-floating-instructions">
                <span>📍 Click anywhere on map to add a stop</span>
                {isAnalyzing && <span style={{ color: '#38BDF8' }}>• ⚡ Analyzing Road...</span>}
              </div>

              {/* Map Layer Switcher */}
              <div style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                zIndex: 1000,
                display: 'flex',
                background: 'rgba(255,255,255,0.95)',
                borderRadius: '20px',
                padding: '3px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                border: '1px solid #cbd5e1'
              }}>
                <button
                  type="button"
                  onClick={() => setMapLayer('roadmap')}
                  style={{
                    border: 'none',
                    background: mapLayer === 'roadmap' ? '#2563EB' : 'transparent',
                    color: mapLayer === 'roadmap' ? '#fff' : '#64748B',
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Google Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapLayer('satellite')}
                  style={{
                    border: 'none',
                    background: mapLayer === 'satellite' ? '#2563EB' : 'transparent',
                    color: mapLayer === 'satellite' ? '#fff' : '#64748B',
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Satellite
                </button>
              </div>

              {/* Leaflet Map with Google Maps Tiles */}
              <MapContainer
                center={[13.08, 74.85]}
                zoom={11}
                style={{ height: '100%', width: '100%' }}
              >
                {mapLayer === 'roadmap' ? (
                  <TileLayer
                    attribution='&copy; Google Maps'
                    url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                    subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                    maxZoom={20}
                  />
                ) : (
                  <TileLayer
                    attribution='&copy; Google Maps Satellite'
                    url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                    subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                    maxZoom={20}
                  />
                )}

                <MapClickHandler onAddStop={handleAddStop} />

                {/* Road Polyline (Outer Glow + Inner Line) */}
                {roadGeometry.length > 0 && (
                  <>
                    <Polyline
                      positions={roadGeometry}
                      pathOptions={{
                        color: '#1d4ed8',
                        weight: 8,
                        opacity: 0.45,
                        lineJoin: 'round',
                        lineCap: 'round',
                      }}
                    />
                    <Polyline
                      positions={roadGeometry}
                      pathOptions={{
                        color: '#2563eb',
                        weight: 5,
                        opacity: 0.95,
                        lineJoin: 'round',
                        lineCap: 'round',
                      }}
                    />
                  </>
                )}

                {/* Intermediate Stops Markers */}
                {stops.map((stop, index) => (
                  <Marker
                    key={stop.id}
                    position={[stop.latitude, stop.longitude]}
                    icon={createStopIcon(index + 1, index === 0)}
                    draggable={true}
                    eventHandlers={{
                      dragend: (e) => {
                        const marker = e.target;
                        handleStopDrag(index, marker.getLatLng());
                      },
                    }}
                  >
                    <Popup>
                      <div style={{ padding: '4px' }}>
                        <strong>Stop {index + 1}: {stop.name}</strong><br />
                        <span style={{ fontSize: '11px', color: '#64748B' }}>
                          Lat: {stop.latitude.toFixed(4)}, Lng: {stop.longitude.toFixed(4)}
                        </span><br />
                        <span style={{ fontSize: '11px', color: '#2563EB' }}>
                          Drag marker to fine-tune road position
                        </span>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Fixed Destination Marker: NMAMIT College, Nitte */}
                <Marker
                  position={[NMAMIT_DESTINATION.latitude, NMAMIT_DESTINATION.longitude]}
                  icon={destinationIcon}
                >
                  <Popup>
                    <div style={{ padding: '6px' }}>
                      <strong style={{ color: '#DC2626', fontSize: '14px' }}>
                        🎓 NMAMIT College, Nitte
                      </strong><br />
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                        Fixed Final Campus Destination
                      </span><br />
                      <span style={{ fontSize: '11px', color: '#64748B' }}>
                        Nitte, Karkala Taluk, Udupi Dist
                      </span>
                    </div>
                  </Popup>
                </Marker>

                {/* Auto Bounds Fitter */}
                {roadGeometry.length > 1 && (
                  <RouteBoundsFitter points={roadGeometry} />
                )}
              </MapContainer>

              {/* Floating Route Statistics Banner */}
              <div className="map-stats-banner">
                <div className="stat-item">
                  <span className="stat-label">Total Distance</span>
                  <span className="stat-value" style={{ color: '#2563EB' }}>
                    {totalDistanceKm > 0 ? `${totalDistanceKm} km` : '--'}
                  </span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-label">Estimated Time</span>
                  <span className="stat-value" style={{ color: '#10B981' }}>
                    {estimatedDurationMin > 0 ? (
                      estimatedDurationMin >= 60 ? 
                      `${Math.floor(estimatedDurationMin / 60)}h ${estimatedDurationMin % 60}m` : 
                      `${estimatedDurationMin} mins`
                    ) : '--'}
                  </span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-label">Total Stops</span>
                  <span className="stat-value">
                    {stops.length + 1}
                  </span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-label">End Destination</span>
                  <span className="stat-value" style={{ color: '#EF4444', fontSize: '14px' }}>
                    NMAMIT Nitte
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Saved Routes Table in Firestore */}
          {savedRoutes.length > 0 && (
            <div className="panel-card" style={{ marginTop: '1rem' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1E293B', marginBottom: '14px' }}>
                Existing Routes in Database ({savedRoutes.length})
              </h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Route Name</th>
                    <th>Origin</th>
                    <th>Destination</th>
                    <th>Stops</th>
                    <th>Distance</th>
                    <th>Est. Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {savedRoutes.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700, color: '#1E293B' }}>{r.name}</td>
                      <td>{r.startPoint}</td>
                      <td style={{ fontWeight: 700, color: '#DC2626' }}>{r.endPoint}</td>
                      <td>{(r.stops || []).length} stops</td>
                      <td>{r.totalDistanceKm ? `${r.totalDistanceKm} km` : '--'}</td>
                      <td>{r.estimatedDurationMin ? `${r.estimatedDurationMin} mins` : '--'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-action-outline"
                          style={{ padding: '6px 12px', marginRight: '6px' }}
                          onClick={() => handleLoadSavedRoute(r)}
                        >
                          Load on Map
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          style={{ padding: '6px 10px' }}
                          onClick={() => handleDeleteSavedRoute(r.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageRoutes;

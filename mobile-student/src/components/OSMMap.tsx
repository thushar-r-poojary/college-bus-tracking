import React, { useRef, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
const WebViewComponent: any = WebView;
import { BusStop, NITTE_ROUTE_STOPS } from '../constants/routeData';
import { NITTE_ROAD_POLYLINE } from '../constants/roadGeometry';

interface OSMMapProps {
  busLocation: { latitude: number; longitude: number };
  userLocation?: { latitude: number; longitude: number } | null;
  busId?: string;
  stops?: BusStop[];
  roadPolyline?: [number, number][];
  zoom?: number;
}

export const OSMMap: React.FC<OSMMapProps> = ({ 
  busLocation, 
  userLocation = null,
  busId = 'BUS-05', 
  stops = NITTE_ROUTE_STOPS,
  roadPolyline = NITTE_ROAD_POLYLINE,
  zoom = 13 
}) => {
  const webViewRef = useRef<any>(null);

  const stopsJson = JSON.stringify(stops);
  const initialUserJson = JSON.stringify(userLocation);
  const roadJson = JSON.stringify(roadPolyline);

  const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body, html, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #e2e8f0; }
    .bus-marker {
      background: #2563eb;
      color: white;
      border: 3px solid white;
      border-radius: 50%;
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      box-shadow: 0 4px 12px rgba(37,99,235,0.5);
      animation: pulse 2s infinite;
    }
    .user-marker {
      background: #10b981;
      color: white;
      border: 3px solid white;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      box-shadow: 0 4px 12px rgba(16,185,129,0.6);
    }
    .stop-marker {
      background: white;
      border: 2px solid #475569;
      border-radius: 50%;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    }
    .destination-marker {
      background: #ef4444;
      border: 3px solid white;
      border-radius: 50%;
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      box-shadow: 0 4px 12px rgba(239,68,68,0.6);
    }
    .leaflet-control-attribution { display: none !important; }
    .layer-control {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 1000;
      display: flex;
      background: rgba(255, 255, 255, 0.95);
      border-radius: 20px;
      padding: 3px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.18);
      border: 1px solid #e2e8f0;
    }
    .layer-btn {
      border: none;
      background: transparent;
      padding: 5px 10px;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      border-radius: 14px;
      cursor: pointer;
    }
    .layer-btn.active {
      background: #2563eb;
      color: #ffffff;
    }
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.08); }
      100% { transform: scale(1); }
    }
  </style>
</head>
<body>
  <div class="layer-control">
    <button id="btn-road" class="layer-btn active" onclick="switchLayer('road')">Google Map</button>
    <button id="btn-sat" class="layer-btn" onclick="switchLayer('sat')">Satellite</button>
  </div>
  <div id="map"></div>
  <script>
    var stops = ${stopsJson};
    var initialUser = ${initialUserJson};
    var preloadedRoad = ${roadJson};
    
    var map = L.map('map', { zoomControl: false }).setView([${busLocation.latitude}, ${busLocation.longitude}], ${zoom});
    
    // Google Maps Tile Layers
    var googleRoads = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    var googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    // Default: Google Maps Standard Roadmap
    googleRoads.addTo(map);

    function switchLayer(type) {
      if (type === 'sat') {
        map.removeLayer(googleRoads);
        googleHybrid.addTo(map);
        document.getElementById('btn-road').className = 'layer-btn';
        document.getElementById('btn-sat').className = 'layer-btn active';
      } else {
        map.removeLayer(googleHybrid);
        googleRoads.addTo(map);
        document.getElementById('btn-road').className = 'layer-btn active';
        document.getElementById('btn-sat').className = 'layer-btn';
      }
    }

    // Function to draw Google Maps style road navigation lines
    var roadCasingLayer = null;
    var roadCoreLayer = null;
    function renderRoad(coords) {
      if (!coords || coords.length === 0) return;
      if (roadCasingLayer) map.removeLayer(roadCasingLayer);
      if (roadCoreLayer) map.removeLayer(roadCoreLayer);

      // Outer highway casing / glow (Google Maps style)
      roadCasingLayer = L.polyline(coords, {
        color: '#1d4ed8',
        weight: 8,
        opacity: 0.45,
        lineJoin: 'round',
        lineCap: 'round'
      }).addTo(map);

      // Inner vibrant road line
      roadCoreLayer = L.polyline(coords, {
        color: '#2563eb',
        weight: 5,
        opacity: 0.95,
        lineJoin: 'round',
        lineCap: 'round'
      }).addTo(map);
    }

    if (preloadedRoad && preloadedRoad.length > 0) {
      renderRoad(preloadedRoad);
    } else {
      // Fallback: Query OSRM driving engine dynamically
      var osrmWaypoints = stops.map(function(s) { return s.longitude + ',' + s.latitude; }).join(';');
      fetch('https://router.project-osrm.org/route/v1/driving/' + osrmWaypoints + '?overview=full&geometries=geojson')
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data && data.routes && data.routes[0]) {
            var roadPts = data.routes[0].geometry.coordinates.map(function(c) { return [c[1], c[0]]; });
            renderRoad(roadPts);
          }
        })
        .catch(function(e) {
          // Fallback to straight stop connections if offline
          renderRoad(stops.map(function(s) { return [s.latitude, s.longitude]; }));
        });
    }

    // Render Stops along the road
    stops.forEach(function(s, idx) {
      var isLast = (idx === stops.length - 1);
      var iconHtml = isLast ? 
        '<div class="destination-marker">🎓</div>' : 
        '<div class="stop-marker">🚏</div>';
      var stopIcon = L.divIcon({
        className: 'custom-stop-icon',
        html: iconHtml,
        iconSize: isLast ? [38, 38] : [28, 28],
        iconAnchor: isLast ? [19, 19] : [14, 14]
      });

      var marker = L.marker([s.latitude, s.longitude], { icon: stopIcon }).addTo(map);
      marker.bindPopup("<b>" + s.name + "</b>" + (isLast ? "<br><span style='color:red;'>Final Destination</span>" : ""));
    });

    // Bus Marker
    var busIcon = L.divIcon({
      className: 'custom-bus-icon',
      html: '<div class="bus-marker">🚌</div>',
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
    var busMarker = L.marker([${busLocation.latitude}, ${busLocation.longitude}], { icon: busIcon, zIndexOffset: 1000 }).addTo(map);
    busMarker.bindPopup("<b>${busId}</b><br>Live Bus Location");

    // Student / User Marker
    var userMarker = null;
    function setUserMarker(lat, lng) {
      var userIcon = L.divIcon({
        className: 'custom-user-icon',
        html: '<div class="user-marker">📍</div>',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });
      if (!userMarker) {
        userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 900 }).addTo(map);
        userMarker.bindPopup("<b>You are here</b><br>Your pickup location");
      } else {
        userMarker.setLatLng([lat, lng]);
      }
    }

    if (initialUser && initialUser.latitude && initialUser.longitude) {
      setUserMarker(initialUser.latitude, initialUser.longitude);
    }

    // Auto fit bounds to comfortably frame the bus, route, and student
    var allPoints = stops.map(function(s) { return [s.latitude, s.longitude]; });
    allPoints.push([${busLocation.latitude}, ${busLocation.longitude}]);
    if (initialUser && initialUser.latitude) {
      allPoints.push([initialUser.latitude, initialUser.longitude]);
    }
    if (allPoints.length > 1) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [40, 40], maxZoom: 15 });
    }

    // Live update functions
    function updateBusLocation(lat, lng) {
      if (busMarker) {
        busMarker.setLatLng([lat, lng]);
      }
    }

    function updateUserLocation(lat, lng) {
      setUserMarker(lat, lng);
    }
  </script>
</body>
</html>
  `;

  useEffect(() => {
    if (webViewRef.current && busLocation) {
      webViewRef.current.injectJavaScript(`
        if (typeof updateBusLocation === 'function') {
          updateBusLocation(${busLocation.latitude}, ${busLocation.longitude});
        }
        true;
      `);
    }
  }, [busLocation.latitude, busLocation.longitude]);

  useEffect(() => {
    if (webViewRef.current && userLocation && userLocation.latitude) {
      webViewRef.current.injectJavaScript(`
        if (typeof updateUserLocation === 'function') {
          updateUserLocation(${userLocation.latitude}, ${userLocation.longitude});
        }
        true;
      `);
    }
  }, [userLocation?.latitude, userLocation?.longitude]);

  return (
    <View style={styles.container}>
      <WebViewComponent
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: leafletHtml }}
        style={styles.map}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scrollEnabled={false}
        scalesPageToFit={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
    backgroundColor: '#e2e8f0',
  },
});

export default OSMMap;

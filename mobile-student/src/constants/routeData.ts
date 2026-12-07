export interface BusStop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export const NITTE_ROUTE_STOPS: BusStop[] = [
  { id: 'stop-1', name: 'Mangalore (Pumpwell)', latitude: 12.8732, longitude: 74.8458 },
  { id: 'stop-2', name: 'Kuntikana', latitude: 12.9056, longitude: 74.8482 },
  { id: 'stop-3', name: 'Surathkal (NITK)', latitude: 13.0089, longitude: 74.7933 },
  { id: 'stop-4', name: 'Mulki', latitude: 13.0934, longitude: 74.7946 },
  { id: 'stop-5', name: 'Padubidri', latitude: 13.1362, longitude: 74.7972 },
  { id: 'stop-6', name: 'Belman', latitude: 13.1818, longitude: 74.8872 },
  { id: 'stop-7', name: 'NMAMIT College (Nitte)', latitude: 13.1830, longitude: 74.9339 }
];

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function calculateETA(distanceKm: number, currentSpeedKmh: number = 0): {
  minutes: number;
  formattedText: string;
} {
  // If moving, use live speed with a floor; otherwise use realistic average (35 km/h)
  const effectiveSpeed = currentSpeedKmh > 10 ? currentSpeedKmh : 35;
  const minutes = Math.max(1, Math.round((distanceKm / effectiveSpeed) * 60));

  if (distanceKm <= 0.2) {
    return { minutes: 1, formattedText: 'Arriving now (< 1 min)' };
  }

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remMins = minutes % 60;
    return {
      minutes,
      formattedText: `${hours}h ${remMins}m (${distanceKm.toFixed(1)} km away)`
    };
  }

  return {
    minutes,
    formattedText: `${minutes} mins (${distanceKm.toFixed(1)} km away)`
  };
}

export function getNextStop(busLat: number, busLng: number): BusStop {
  let nearestStop = NITTE_ROUTE_STOPS[NITTE_ROUTE_STOPS.length - 1];
  let minDistance = Infinity;

  // Find the closest upcoming stop along the path
  for (let i = 0; i < NITTE_ROUTE_STOPS.length; i++) {
    const stop = NITTE_ROUTE_STOPS[i];
    const dist = calculateDistanceKm(busLat, busLng, stop.latitude, stop.longitude);
    if (dist < minDistance) {
      minDistance = dist;
      // If we are very close to stop i, the next stop is i + 1 (unless it's the destination)
      nearestStop = (dist < 0.5 && i + 1 < NITTE_ROUTE_STOPS.length) 
        ? NITTE_ROUTE_STOPS[i + 1] 
        : stop;
    }
  }

  return nearestStop;
}

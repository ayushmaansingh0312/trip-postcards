import { haversineKm } from "./geo";

export interface City {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

// Compact bundled gazetteer: [name, country, lat, lon]. Offline, no paid geocoding API.
const RAW: [string, string, number, number][] = [
  ["Paris", "France", 48.86, 2.35], ["Nice", "France", 43.7, 7.27], ["Lyon", "France", 45.76, 4.84],
  ["London", "United Kingdom", 51.51, -0.13], ["Edinburgh", "United Kingdom", 55.95, -3.19],
  ["Dublin", "Ireland", 53.35, -6.26], ["Rome", "Italy", 41.9, 12.5], ["Venice", "Italy", 45.44, 12.33],
  ["Florence", "Italy", 43.77, 11.26], ["Milan", "Italy", 45.46, 9.19], ["Naples", "Italy", 40.85, 14.27],
  ["Barcelona", "Spain", 41.39, 2.17], ["Madrid", "Spain", 40.42, -3.7], ["Seville", "Spain", 37.39, -5.99],
  ["Lisbon", "Portugal", 38.72, -9.14], ["Porto", "Portugal", 41.15, -8.61],
  ["Amsterdam", "Netherlands", 52.37, 4.9], ["Brussels", "Belgium", 50.85, 4.35],
  ["Berlin", "Germany", 52.52, 13.4], ["Munich", "Germany", 48.14, 11.58], ["Hamburg", "Germany", 53.55, 9.99],
  ["Vienna", "Austria", 48.21, 16.37], ["Prague", "Czechia", 50.08, 14.44], ["Budapest", "Hungary", 47.5, 19.04],
  ["Warsaw", "Poland", 52.23, 21.01], ["Krakow", "Poland", 50.06, 19.94], ["Zurich", "Switzerland", 47.38, 8.54],
  ["Geneva", "Switzerland", 46.2, 6.14], ["Copenhagen", "Denmark", 55.68, 12.57], ["Stockholm", "Sweden", 59.33, 18.07],
  ["Oslo", "Norway", 59.91, 10.75], ["Helsinki", "Finland", 60.17, 24.94], ["Reykjavik", "Iceland", 64.15, -21.94],
  ["Athens", "Greece", 37.98, 23.73], ["Santorini", "Greece", 36.39, 25.46], ["Istanbul", "Turkey", 41.01, 28.98],
  ["Dubrovnik", "Croatia", 42.65, 18.09], ["Split", "Croatia", 43.51, 16.44],
  ["Moscow", "Russia", 55.76, 37.62], ["Saint Petersburg", "Russia", 59.93, 30.34],
  ["New York", "United States", 40.71, -74.01], ["Los Angeles", "United States", 34.05, -118.24],
  ["San Francisco", "United States", 37.77, -122.42], ["Chicago", "United States", 41.88, -87.63],
  ["Miami", "United States", 25.76, -80.19], ["Las Vegas", "United States", 36.17, -115.14],
  ["Seattle", "United States", 47.61, -122.33], ["Boston", "United States", 42.36, -71.06],
  ["Washington", "United States", 38.91, -77.04], ["New Orleans", "United States", 29.95, -90.07],
  ["Honolulu", "United States", 21.31, -157.86], ["Anchorage", "United States", 61.22, -149.9],
  ["Toronto", "Canada", 43.65, -79.38], ["Vancouver", "Canada", 49.28, -123.12], ["Montreal", "Canada", 45.5, -73.57],
  ["Banff", "Canada", 51.18, -115.57], ["Mexico City", "Mexico", 19.43, -99.13], ["Cancun", "Mexico", 21.16, -86.85],
  ["Havana", "Cuba", 23.11, -82.37], ["Panama City", "Panama", 8.98, -79.52],
  ["Rio de Janeiro", "Brazil", -22.91, -43.17], ["Sao Paulo", "Brazil", -23.55, -46.63],
  ["Buenos Aires", "Argentina", -34.6, -58.38], ["Santiago", "Chile", -33.45, -70.67], ["Lima", "Peru", -12.05, -77.04],
  ["Cusco", "Peru", -13.52, -71.97], ["Bogota", "Colombia", 4.71, -74.07], ["Quito", "Ecuador", -0.18, -78.47],
  ["Cairo", "Egypt", 30.04, 31.24], ["Marrakech", "Morocco", 31.63, -8.0], ["Cape Town", "South Africa", -33.92, 18.42],
  ["Johannesburg", "South Africa", -26.2, 28.05], ["Nairobi", "Kenya", -1.29, 36.82], ["Zanzibar", "Tanzania", -6.17, 39.2],
  ["Lagos", "Nigeria", 6.52, 3.38], ["Accra", "Ghana", 5.6, -0.19], ["Tunis", "Tunisia", 36.81, 10.18],
  ["Dubai", "United Arab Emirates", 25.2, 55.27], ["Abu Dhabi", "United Arab Emirates", 24.45, 54.38],
  ["Doha", "Qatar", 25.29, 51.53], ["Tel Aviv", "Israel", 32.09, 34.78], ["Jerusalem", "Israel", 31.77, 35.21],
  ["Amman", "Jordan", 31.95, 35.93], ["Mumbai", "India", 19.08, 72.88], ["Delhi", "India", 28.61, 77.21],
  ["Jaipur", "India", 26.91, 75.79], ["Goa", "India", 15.5, 73.83], ["Bengaluru", "India", 12.97, 77.59],
  ["Kolkata", "India", 22.57, 88.36], ["Chennai", "India", 13.08, 80.27], ["Hyderabad", "India", 17.39, 78.49],
  ["Kathmandu", "Nepal", 27.72, 85.32], ["Colombo", "Sri Lanka", 6.93, 79.86], ["Male", "Maldives", 4.18, 73.51],
  ["Dhaka", "Bangladesh", 23.81, 90.41], ["Karachi", "Pakistan", 24.86, 67.0],
  ["Bangkok", "Thailand", 13.76, 100.5], ["Phuket", "Thailand", 7.88, 98.39], ["Chiang Mai", "Thailand", 18.79, 98.98],
  ["Hanoi", "Vietnam", 21.03, 105.85], ["Ho Chi Minh City", "Vietnam", 10.82, 106.63],
  ["Siem Reap", "Cambodia", 13.36, 103.86], ["Singapore", "Singapore", 1.35, 103.82],
  ["Kuala Lumpur", "Malaysia", 3.14, 101.69], ["Bali", "Indonesia", -8.65, 115.22], ["Jakarta", "Indonesia", -6.21, 106.85],
  ["Manila", "Philippines", 14.6, 120.98], ["Hong Kong", "Hong Kong", 22.32, 114.17],
  ["Shanghai", "China", 31.23, 121.47], ["Beijing", "China", 39.9, 116.41], ["Taipei", "Taiwan", 25.03, 121.57],
  ["Seoul", "South Korea", 37.57, 126.98], ["Tokyo", "Japan", 35.68, 139.69], ["Kyoto", "Japan", 35.01, 135.77],
  ["Osaka", "Japan", 34.69, 135.5], ["Sapporo", "Japan", 43.06, 141.35],
  ["Sydney", "Australia", -33.87, 151.21], ["Melbourne", "Australia", -37.81, 144.96], ["Brisbane", "Australia", -27.47, 153.03],
  ["Perth", "Australia", -31.95, 115.86], ["Auckland", "New Zealand", -36.85, 174.76],
  ["Queenstown", "New Zealand", -45.03, 168.66], ["Fiji", "Fiji", -18.14, 178.44],
];

export const CITIES: City[] = RAW.map(([name, country, lat, lon]) => ({ name, country, lat, lon }));

/** Nearest bundled city to a coordinate, with distance. Always returns a city. */
export function nearestCity(lat: number, lon: number): { city: City; km: number } {
  let best = CITIES[0];
  let bestKm = Infinity;
  for (const c of CITIES) {
    const km = haversineKm(lat, lon, c.lat, c.lon);
    if (km < bestKm) {
      bestKm = km;
      best = c;
    }
  }
  return { city: best, km: bestKm };
}

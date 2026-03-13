import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import _ from 'lodash';

// Fix for default marker icons in Leaflet with React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icons
const startIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const endIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const userIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  className: 'user-marker-icon',
});

// Global ocean currents data (based on actual oceanographic patterns)
const generateGlobalCurrentsGrid = () => {
  const grid = [];

  // Create a grid of lat/lon points every 10 degrees
  for (let lat = -80; lat <= 80; lat += 10) {
    for (let lon = -180; lon <= 170; lon += 10) {
      // Base values
      let speed = 0.1 + Math.random() * 0.2; // 0.1-0.3 m/s
      let direction = Math.random() * 360; // 0-360 degrees

      // Major ocean gyres - based on real patterns

      // North Pacific Gyre (clockwise)
      if (lat >= 20 && lat <= 45 && lon >= -180 && lon <= -120) {
        direction = lon < -150 ? 0 : 90; // North then east
        speed = 0.2 + Math.random() * 0.3;
      }
      if (lat >= 20 && lat <= 45 && lon >= -120 && lon <= -105) {
        direction = 180; // South
        speed = 0.2 + Math.random() * 0.2;
      }

      // South Pacific Gyre (counter-clockwise)
      if (lat >= -40 && lat <= -20 && lon >= -150 && lon <= -80) {
        direction = lon < -110 ? 0 : 270; // North then west
        speed = 0.2 + Math.random() * 0.2;
      }

      // North Atlantic Gyre (clockwise)
      if (lat >= 20 && lat <= 45 && lon >= -80 && lon <= -20) {
        direction = lon < -50 ? 0 : 90; // North then east
        speed = 0.2 + Math.random() * 0.3;
      }
      if (lat >= 20 && lat <= 45 && lon >= -20 && lon <= 0) {
        direction = 180; // South
        speed = 0.1 + Math.random() * 0.2;
      }

      // South Atlantic Gyre (counter-clockwise)
      if (lat >= -40 && lat <= -20 && lon >= -40 && lon <= 20) {
        direction = lon < -10 ? 0 : 270; // North then west
        speed = 0.1 + Math.random() * 0.2;
      }

      // Indian Ocean Gyre (counter-clockwise in southern hemisphere)
      if (lat >= -40 && lat <= -20 && lon >= 50 && lon <= 110) {
        direction = lon < 80 ? 0 : 270; // North then west
        speed = 0.1 + Math.random() * 0.3;
      }

      // Equatorial Counter Current (west to east)
      if (lat >= -10 && lat <= 10) {
        direction = 90; // East
        speed = 0.3 + Math.random() * 0.3;
      }

      // Antarctic Circumpolar Current (west to east, very strong)
      if (lat <= -50) {
        direction = 90; // East
        speed = 0.5 + Math.random() * 0.5;
      }

      // Gulf Stream (very strong, northeast)
      if (lat >= 25 && lat <= 45 && lon >= -80 && lon <= -50) {
        direction = 45; // Northeast
        speed = 0.8 + Math.random() * 1.2;
      }

      // Kuroshio Current (very strong, northeast)
      if (lat >= 25 && lat <= 40 && lon >= 130 && lon <= 160) {
        direction = 45; // Northeast
        speed = 0.8 + Math.random() * 1.0;
      }

      // Add some randomness
      direction += (Math.random() - 0.5) * 20;
      speed += (Math.random() - 0.5) * 0.1;

      // Add to grid
      grid.push({
        lat: lat,
        lon: lon,
        speed: Math.max(0.05, speed), // Min 0.05 m/s
        direction: (direction + 360) % 360 // Normalize direction to 0-360
      });
    }
  }

  return grid;
};

// Generate the global currents grid
const globalCurrentsGrid = generateGlobalCurrentsGrid();

// Function to find the nearest current data point
const findNearestCurrents = (lat, lon, grid) => {
  let nearest = null;
  let minDistance = Infinity;

  grid.forEach(point => {
    const distance = Math.sqrt(
      Math.pow(point.lat - lat, 2) +
      Math.pow(point.lon - lon, 2)
    );

    if (distance < minDistance) {
      minDistance = distance;
      nearest = point;
    }
  });

  return nearest;
};

// Actual global starting locations based on plastic pollution hotspots
const globalStartingLocations = [
  // North America
  { id: 1, name: "San Francisco Bay", location: [37.8, -122.5], region: "North America", difficulty: "easy" },
  { id: 2, name: "Los Angeles Coast", location: [33.7, -118.2], region: "North America", difficulty: "easy" },
  { id: 3, name: "Gulf of Mexico", location: [26.0, -90.0], region: "North America", difficulty: "medium" },
  { id: 4, name: "New York Harbor", location: [40.7, -74.0], region: "North America", difficulty: "easy" },
  { id: 5, name: "Chesapeake Bay", location: [37.5, -76.1], region: "North America", difficulty: "easy" },
  { id: 6, name: "Great Pacific Garbage Patch", location: [38.0, -145.0], region: "Pacific Ocean", difficulty: "hard" },

  // South America
  { id: 7, name: "Amazon River Mouth", location: [0.0, -50.0], region: "South America", difficulty: "medium" },
  { id: 8, name: "Rio de Janeiro Coast", location: [-22.9, -43.2], region: "South America", difficulty: "medium" },
  { id: 9, name: "Lima Coast", location: [-12.0, -77.2], region: "South America", difficulty: "medium" },

  // Europe
  { id: 10, name: "Mediterranean Sea", location: [38.0, 15.0], region: "Europe", difficulty: "medium" },
  { id: 11, name: "North Sea", location: [56.0, 3.0], region: "Europe", difficulty: "medium" },
  { id: 12, name: "Baltic Sea", location: [58.0, 20.0], region: "Europe", difficulty: "easy" },
  { id: 13, name: "Thames Estuary", location: [51.5, 0.6], region: "Europe", difficulty: "easy" },

  // Asia
  { id: 14, name: "Tokyo Bay", location: [35.5, 139.8], region: "Asia", difficulty: "easy" },
  { id: 15, name: "Yangtze River Delta", location: [31.5, 121.5], region: "Asia", difficulty: "medium" },
  { id: 16, name: "Ganges River Delta", location: [22.0, 90.0], region: "Asia", difficulty: "medium" },
  { id: 17, name: "Manila Bay", location: [14.5, 120.8], region: "Asia", difficulty: "easy" },
  { id: 18, name: "Mekong River Delta", location: [9.8, 106.3], region: "Asia", difficulty: "medium" },
  { id: 19, name: "South China Sea", location: [15.0, 115.0], region: "Asia", difficulty: "hard" },

  // Africa
  { id: 20, name: "Nile River Delta", location: [31.5, 31.0], region: "Africa", difficulty: "medium" },
  { id: 21, name: "Lagos Coast", location: [6.5, 3.4], region: "Africa", difficulty: "medium" },
  { id: 22, name: "Cape Town Coast", location: [-33.9, 18.4], region: "Africa", difficulty: "medium" },

  // Australia and Oceania
  { id: 23, name: "Sydney Harbor", location: [-33.9, 151.2], region: "Oceania", difficulty: "easy" },
  { id: 24, name: "Great Barrier Reef", location: [-18.0, 147.0], region: "Oceania", difficulty: "medium" },
  { id: 25, name: "South Pacific Gyre", location: [-25.0, -150.0], region: "Pacific Ocean", difficulty: "hard" },

  // Major Ocean Gyres and Hotspots
  { id: 26, name: "North Atlantic Gyre", location: [30.0, -45.0], region: "Atlantic Ocean", difficulty: "hard" },
  { id: 27, name: "South Atlantic Gyre", location: [-30.0, -15.0], region: "Atlantic Ocean", difficulty: "hard" },
  { id: 28, name: "Indian Ocean Gyre", location: [-30.0, 80.0], region: "Indian Ocean", difficulty: "hard" },
  { id: 29, name: "Gulf Stream", location: [38.0, -70.0], region: "Atlantic Ocean", difficulty: "hard" },
  { id: 30, name: "Kuroshio Current", location: [35.0, 145.0], region: "Pacific Ocean", difficulty: "hard" }
];

// Function to calculate drift using the global currents grid (realistic simulation)
const calculateDriftWithRealData = (startLocation, years = 5) => {
  // Each step represents one month
  const stepsPerYear = 12;
  const totalSteps = years * stepsPerYear;

  let currentLat = startLocation[0];
  let currentLon = startLocation[1];

  // Store the path for visualization
  const path = [[currentLat, currentLon]];
  const monthlyPath = [[currentLat, currentLon]];

  // Time step in seconds (1 month)
  const timeStep = 30 * 24 * 60 * 60; // 30 days in seconds

  // Earth's radius in meters
  const earthRadius = 6371000;

  for (let step = 0; step < totalSteps; step++) {
    // Find nearest current data
    const current = findNearestCurrents(currentLat, currentLon, globalCurrentsGrid);

    if (!current) continue;

    // Convert direction from degrees to radians
    const directionRad = current.direction * (Math.PI / 180);

    // Calculate velocity components
    const uVelocity = current.speed * Math.sin(directionRad); // East/West component (m/s)
    const vVelocity = current.speed * Math.cos(directionRad); // North/South component (m/s)

    // Calculate distance traveled in meters
    const distanceEW = uVelocity * timeStep;
    const distanceNS = vVelocity * timeStep;

    // Convert distance to degrees (approximate)
    const currentLatRad = currentLat * (Math.PI / 180);
    const lonChange = (distanceEW / (earthRadius * Math.cos(currentLatRad))) * (180 / Math.PI);
    const latChange = (distanceNS / earthRadius) * (180 / Math.PI);

    // Update position
    currentLat += latChange;
    currentLon += lonChange;

    // Normalize longitude to -180 to 180
    if (currentLon > 180) currentLon -= 360;
    if (currentLon < -180) currentLon += 360;

    // Constrain latitude to -90 to 90
    currentLat = Math.max(-90, Math.min(90, currentLat));

    // Add to monthly path
    monthlyPath.push([currentLat, currentLon]);

    // Add to yearly path if it's a year mark or the final position
    if (step % stepsPerYear === 0 || step === totalSteps - 1) {
      path.push([currentLat, currentLon]);
    }
  }

  return {
    endLocation: [currentLat, currentLon],
    path: path,
    monthlyPath: monthlyPath
  };
};

// Enhanced educational facts about plastic pollution
const plasticFacts = [
  "Every year, about 8-12 million tons of plastic waste enters the oceans, equivalent to dumping a garbage truck of plastic into the ocean every minute.",
  "Plastic takes anywhere from 20 to 500 years to decompose in the ocean. A plastic bottle can last for 450 years.",
  "The Great Pacific Garbage Patch is a collection of marine debris in the North Pacific Ocean spanning 1.6 million square kilometers - about twice the size of Texas.",
  "Microplastics have been found in 94% of tap water samples in the US and in the deepest parts of the ocean, including the Mariana Trench.",
  "By 2050, there could be more plastic than fish in the world's oceans by weight according to the Ellen MacArthur Foundation.",
  "Ocean currents called gyres trap plastic debris in giant patches. The five major ocean gyres are in the North Pacific, South Pacific, North Atlantic, South Atlantic, and Indian Ocean.",
  "Ocean plastics harm over 700 marine species. At least 100,000 marine mammals die from plastic pollution annually.",
  "Less than 10% of all plastic ever produced has been recycled. About 79% accumulates in landfills or the environment.",
  "Plastic in the ocean absorbs toxic chemicals, which can then enter the food chain when consumed by marine animals, potentially affecting human health.",
  "The North Pacific Gyre contains the largest collection of plastic in the ocean, influenced by the Kuroshio and California currents.",
  "About 80% of marine plastic pollution comes from land-based sources, with the remaining 20% from marine activities like fishing and shipping.",
  "The Gulf Stream in the Atlantic Ocean can carry plastic debris from the US East Coast to Europe in about 3-4 years.",
  "The strongest ocean current is the Antarctic Circumpolar Current, moving at speeds up to 4 km/h and transporting plastic around the entire Southern Ocean.",
  "Ocean currents move differently at different depths - plastic that sinks encounters different current patterns than floating plastic.",
  "Coastal cleanup efforts remove only a tiny fraction of ocean plastic. Most debris is carried by currents to remote areas or sinks to the ocean floor.",
  "The Kuroshio Current is like the Pacific's version of the Gulf Stream, transporting warm water and plastic debris northeastward past Japan.",
  "El Niño and La Niña weather patterns can significantly alter ocean currents, changing plastic drift patterns every few years.",
  "Scientists use satellite-tracked drifting buoys to study ocean currents and predict plastic movement patterns."]

export default PlasticDriftGame;
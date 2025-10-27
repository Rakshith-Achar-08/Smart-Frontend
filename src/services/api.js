import axios from 'axios';

// Use YOUR Spring Boot backend URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api'; 
// We don't need SMART_BACKEND_URL anymore

// Main axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

// --- Interceptors (Keep these as they are) ---
api.interceptors.request.use(/* ... */);
api.interceptors.response.use(/* ... */);
// ---------------------------------------------


// Functions used primarily by SearchRoute.js
export const busService = {

  /** * CHANGE 1: Fetches ALL buses for the main search list
   * Calls your: GET /api/buses
   */
  getRoutes: async () => {
    try {
      // Calls your /api/buses endpoint
      const response = await api.get('/buses'); 
      // Map Java names to React names
      return response.data.map(bus => ({
        routeNumber: bus.busNumber,    
        routeName: bus.startPoint + ' ⇔ ' + bus.endPoint, // Build route name
        origin: bus.startPoint, 
        destination: bus.endPoint,  
        serviceType: bus.category,     
        // Add defaults expected by React code
        distance: 'N/A', 
        frequency: 'N/A',
        operatingHours: 'N/A',
        stops: [] // Stops will be fetched later in getRouteDetails
      }));
    } catch (error) {
      console.error('API Error fetching all buses:', error);
      throw error;
    }
  },

  /**
   * CHANGE 2: Fetches all stops from your 'stops' table
   * Calls your: GET /api/stops
   */
  getStops: async () => {
    try {
      // Calls your /api/stops endpoint
      const response = await api.get('/stops'); 
      return response.data;
    } catch (error) {
      console.error('API Error fetching stops:', error);
      throw error;
    }
  },

  // --- getRoute and searchRoutes in the original busService are not used by your components ---
  // --- We can remove them or leave them ---
};


// Functions used primarily by TrackBus.js and SearchRoute.js details view
export const apiService = {

  /**
   * CHANGE 3: Fetches the initial list of all buses for TrackBus.js suggestions
   * Calls your: GET /api/buses
   * Renamed from getAllRunningBuses
   */
   getAllBuses: async () => { 
    try {
        const response = await api.get('/buses'); 
        // Map to the simpler structure needed for TrackBus list/suggestions
        return response.data.map(bus => ({
            number: bus.busNumber,
            route: bus.startPoint + ' ⇔ ' + bus.endPoint,
            routeId: bus.routeId 
        }));
    } catch (error) {
        console.error('API Error fetching all buses:', error);
        throw error;
    }
  },

  /**
   * CHANGE 4: Fetches details AND route shape for ONE bus by busNumber
   * Used by TrackBus.js when a bus is selected
   * Calls your: GET /api/buses/track?busNumber=...
   */
  getBusLocation: async (busNumber) => {
    try {
      // Calls your track endpoint
      const response = await api.get(`/buses/track?busNumber=${busNumber}`);
      // Your backend returns a list, take the first result
      const data = response.data[0]; 
      
      if (!data) throw new Error(`Bus ${busNumber} not found`);

      // Map the backend DTO to the structure React expects
      return {
        number: data.busInfo.busNumber,       
        route: data.busInfo.startPoint + ' ⇔ ' + data.busInfo.endPoint, 
        details: data.busInfo, // Store full details
        routeShape: data.routeShape // Store shape for map
        // Note: The original React code expected a 'trips' array with lat/lng.
        // We are replacing that with 'routeShape'. The map drawing code needs adjustment.
      };
    } catch (error) {
      console.error('API Error fetching bus location:', error);
      throw error; 
    }
  },

  /**
   * CHANGE 5: Fetches details AND route shape AND stops for ONE bus by busNumber
   * Used by SearchRoute.js when a route is selected from the dropdown
   * Also Calls your: GET /api/buses/track?busNumber=...
   * Plus: GET /api/journey/stops/{routeId}
   */
  getRouteDetails: async (busNumber) => {
    try {
      // Step 1: Get the main bus info and shape
      const trackResponse = await api.get(`/buses/track?busNumber=${busNumber}`);
      const trackData = trackResponse.data[0];
      if (!trackData) throw new Error(`Bus ${busNumber} not found for details`);

      // Step 2: Get the intermediate stops using the routeId
      let intermediateStops = [];
      if (trackData.busInfo && trackData.busInfo.routeId) {
          try {
              const stopsResponse = await api.get(`/journey/stops/${trackData.busInfo.routeId}`);
              intermediateStops = stopsResponse.data;
          } catch (stopError) {
              console.warn(`Could not fetch intermediate stops for route ${trackData.busInfo.routeId}:`, stopError);
          }
      }

      // Step 3: Map everything to the structure SearchRoute.js expects
      return {
        routeNumber: trackData.busInfo.busNumber,
        routeName: trackData.busInfo.routeName || (trackData.busInfo.startPoint + ' ⇔ ' + trackData.busInfo.endPoint), // Use routeName if available
        origin: trackData.busInfo.startPoint,
        destination: trackData.busInfo.endPoint,
        serviceType: trackData.busInfo.category,
        stops: intermediateStops.map(stop => stop.stopName), // Map stops to just names
        routeShape: trackData.routeShape, // Include shape data
        // Add defaults
        distance: 'N/A',
        frequency: 'N/A',
        operatingHours: 'N/A'
      };
    } catch (error) {
      console.error('API Error getting route details:', error);
      throw error;
    }
  },

  /**
   * NO CHANGE: Leave this as is. It will fail, and SearchRoute.js
   * will correctly fall back to its demo data for live bus locations.
   */
  getRunningBusesOnRoute: async (routeNumber) => {
    try {
      const response = await api.get(`/routes/${routeNumber}/buses`); // This endpoint doesn't exist
      return response.data;
    } catch (error) {
      console.error('API Error (expected for demo fallback):', error);
      throw error;
    }
  },

  // --- All other functions are not needed by these components, leave as is ---
};

export default api; // Export the main axios instance






// import axios from 'axios';

// const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
// const SMART_BACKEND_URL = 'http://localhost:8080';

// const api = axios.create({
//   baseURL: API_BASE_URL,
//   timeout: 10000,
//   headers: { 'Content-Type': 'application/json' }
// });

// // Request interceptor
// api.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem('bmtc_token');
//     if (token) config.headers.Authorization = `Bearer ${token}`;
//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// // Response interceptor
// api.interceptors.response.use(
//   (response) => response,
//   (error) => {
//     if (error.response?.status === 401) {
//       localStorage.removeItem('bmtc_token');
//       window.location.href = '/';
//     }
//     return Promise.reject(error);
//   }
// );

// export const busService = {
//   // Smart Backend Routes API
//   getRoutes: async () => {
//     try {
//       const response = await axios.get(`${SMART_BACKEND_URL}/api/routes`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   getRoute: async (routeId) => {
//     try {
//       const response = await axios.get(`${SMART_BACKEND_URL}/api/routes/${routeId}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   getStops: async () => {
//     try {
//       const response = await axios.get(`${SMART_BACKEND_URL}/api/stops`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   searchRoutes: async (query) => {
//     try {
//       const response = await axios.get(`${SMART_BACKEND_URL}/api/routes/search?q=${query}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   }
// };

// export const apiService = {
//   // Bus Tracking
//   getAllRunningBuses: async () => {
//     try {
//       const response = await api.get('/buses/running');
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   getBusLocation: async (busNumber) => {
//     try {
//       const response = await api.get(`/buses/track/${busNumber}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Journey Planning
//   planJourney: async (fromStop, toStop, time = null, date = null) => {
//     try {
//       const params = new URLSearchParams({
//         fromStop,
//         toStop,
//         ...(time && { time }),
//         ...(date && { date })
//       });
//       const response = await axios.get(`${SMART_BACKEND_URL}/api/journey/plan?${params}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   searchRoutes: async (origin, destination, filters = {}) => {
//     try {
//       const response = await api.post('/routes/search', { origin, destination, ...filters });
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Stations
//   getAllStations: async () => {
//     try {
//       const response = await api.get('/stations');
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Timetable
//   getTimeTableByStations: async (origin, destination, date) => {
//     try {
//       const response = await api.post('/timetable/stations', { origin, destination, date });
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Fare
//   calculateFare: async (origin, destination) => {
//     try {
//       const response = await api.post('/fare/calculate', { origin, destination });
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Favorites
//   getFavorites: async (userId) => {
//     try {
//       const response = await api.get(`/users/${userId}/favorites`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   addFavorite: async (userId, routeNumber) => {
//     try {
//       const response = await api.post(`/users/${userId}/favorites`, { routeNumber });
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Notifications
//   createNotification: async (userId, notificationData) => {
//     try {
//       const response = await api.post(`/users/${userId}/notifications`, notificationData);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Feedback
//   submitFeedback: async (feedbackData) => {
//     try {
//       const response = await api.post('/feedback', feedbackData);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Crowd Prediction
//   predictCrowd: async (busNumber) => {
//     try {
//       const response = await api.get(`/crowd/predict/${busNumber}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   // Route Search
//   getAllRoutes: async () => {
//     try {
//       const response = await api.get('/routes');
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   getRouteDetails: async (routeNumber) => {
//     try {
//       const response = await api.get(`/routes/${routeNumber}`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   },

//   getRunningBusesOnRoute: async (routeNumber) => {
//     try {
//       const response = await api.get(`/routes/${routeNumber}/buses`);
//       return response.data;
//     } catch (error) {
//       console.error('API Error:', error);
//       throw error;
//     }
//   }
// };

// export default api;

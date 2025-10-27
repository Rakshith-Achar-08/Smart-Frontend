import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
// Make sure apiService is imported correctly from your services/api.js
import { apiService } from '../services/api'; 
import '../styles/track-bus.css';

const TrackBus = () => {
  const navigate = useNavigate();
  const { language } = useApp();
  const [busNumber, setBusNumber] = useState('');
  // selectedBus will now store { number, route, details: { /* BusDetails */ }, routeShape: [ /* Shape Points */ ] }
  const [selectedBus, setSelectedBus] = useState(null); 
  // Changed state name to reflect it's the list of all buses
  const [availableBuses, setAvailableBuses] = useState([]); 
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false); 
  const [viewType, setViewType] = useState('map');
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  // We'll use polylines for the route path, markers for start/end
  const markers = useRef([]); 
  const polylines = useRef([]); 

  useEffect(() => {
    loadAvailableBuses(); // Load the list of all buses on initial render
    if (window.google && mapRef.current && !mapInstance.current) {
        initMap();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initMap = () => {
    if (!mapRef.current || !window.google) return;
    mapInstance.current = new window.google.maps.Map(mapRef.current, {
        zoom: 12,
        center: { lat: 12.9716, lng: 77.5946 } // Center of Bangalore
    });
  };

  // Renamed function and updated API call
  const loadAvailableBuses = async () => {
    setLoading(true);
    try {
      // Use the corrected apiService function from api.js
      const data = await apiService.getAllBuses(); 
      setAvailableBuses(data);
    } catch (error) {
      console.error('Failed to load available buses:', error);
      setAvailableBuses([]); // Set empty on error, no demo data
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value) => {
    setBusNumber(value);
    setSelectedBus(null); // Clear selection when search changes
    clearMap();          // Clear map when search changes

    if (value.length > 0) {
      // Filter the availableBuses list
      const filtered = availableBuses.filter(bus => 
        bus.number.toLowerCase().includes(value.toLowerCase()) || 
        bus.route.toLowerCase().includes(value.toLowerCase())
      );
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const trackBus = async (num) => {
    const busNumToTrack = num || busNumber;
    if (!busNumToTrack) return;

    setLoading(true);
    setSelectedBus(null); // Clear previous selection
    clearMap();          // Clear previous map drawings
    setSuggestions([]); // Hide suggestions

    try {
      // Use the corrected apiService function which returns { number, route, details, routeShape }
      const busData = await apiService.getBusLocation(busNumToTrack); 
      setSelectedBus(busData); 
      // Update the input field in case a suggestion was clicked
      setBusNumber(busData.number); 

      if (mapInstance.current) {
        // Call the updated map function
        displayRouteShapeOnMap(busData.routeShape, busData.details); 
      }
    } catch (error) {
      alert(`Error tracking bus ${busNumToTrack}: ${error.message || 'Bus not found or API error'}`);
      setSelectedBus(null);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to clear map drawings
  const clearMap = () => {
      polylines.current.forEach(p => p.setMap(null));
      polylines.current = [];
      markers.current.forEach(m => m.setMap(null));
      markers.current = [];
      // Optionally reset map center and zoom
      // if (mapInstance.current) {
      //   mapInstance.current.setCenter({ lat: 12.9716, lng: 77.5946 });
      //   mapInstance.current.setZoom(12);
      // }
  }

  // UPDATED: This function now draws the route shape, not live bus locations
  const displayRouteShapeOnMap = (routeShape, busDetails) => {
    if (!mapInstance.current || !window.google || !routeShape || routeShape.length === 0) {
        console.warn("Map not ready or no route shape data available to display.");
        // Optionally show a message to the user
        return;
    }

    clearMap(); // Clear previous drawings

    const bounds = new window.google.maps.LatLngBounds();

    // 1. Create coordinates for the Polyline from the shape data
    const pathCoordinates = routeShape.map(point => {
        const latLng = { lat: point.shapePtLat, lng: point.shapePtLon };
        bounds.extend(latLng); // Extend bounds to include this point
        return latLng;
    });

    // 2. Create the Polyline (the blue line)
    const routePath = new window.google.maps.Polyline({
        path: pathCoordinates,
        geodesic: true,
        strokeColor: '#1976D2', 
        strokeOpacity: 0.8,
        strokeWeight: 5
    });

    // 3. Set the Polyline on the map
    routePath.setMap(mapInstance.current);
    polylines.current.push(routePath); 

    // 4. Add Markers for Start and End points using details from busDetails
    if (pathCoordinates.length > 0 && busDetails) {
        const startMarker = new window.google.maps.Marker({
            position: pathCoordinates[0],
            map: mapInstance.current,
            title: `Start: ${busDetails.startPoint}`,
            // Simple green circle icon
            icon: { path: window.google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: 'green', fillOpacity: 1, strokeWeight: 0 }
        });
        const endMarker = new window.google.maps.Marker({
            position: pathCoordinates[pathCoordinates.length - 1],
            map: mapInstance.current,
            title: `End: ${busDetails.endPoint}`,
            // Simple red circle icon
             icon: { path: window.google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: 'red', fillOpacity: 1, strokeWeight: 0 }
        });
        markers.current.push(startMarker, endMarker);
    }

    // 5. Fit map to show the entire route
    mapInstance.current.fitBounds(bounds);
  };

  // --- Text translations (keep as is) ---
   const t = { /* ... */ };
   const text = t[language];

  return (
    <div>
      {/* Header (keep as is) */}
      <header className="page-header"> {/* ... */} </header>

      <main className="track-bus-main">
        <div className="container">
          <div className="track-layout">
            {/* Search Panel */}
            <div className="search-panel">
              <div className="search-card">
                <h3>Select Bus Number</h3>
                <div className="form-group">
                  <div className="input-with-icon">
                    <i className="fas fa-bus"></i>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Enter bus number (e.g., 402-B)" // Updated placeholder
                      value={busNumber}
                      onChange={e => handleSearch(e.target.value)}
                    />
                  </div>
                  {/* Suggestions Dropdown (uses availableBuses now) */}
                  {suggestions.length > 0 && (
                    <div className="suggestions-dropdown active">
                      {suggestions.map(bus => (
                        // Use correct fields: bus.number, bus.route
                        <div key={bus.number} className="suggestion-item" onClick={() => { trackBus(bus.number); }}>
                          <i className="fas fa-bus"></i>
                          <div>
                            <strong>Bus {bus.number}</strong> 
                            <div style={{fontSize:'0.85rem',color:'#666'}}>{bus.route}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button className="btn btn-primary btn-block" onClick={() => trackBus()} disabled={loading || !busNumber}>
                  {loading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-search"></i>} {text.search}
                </button>
              </div>

              {/* Bus List Card (uses availableBuses now) */}
              <div className="bus-list-card">
                 {/* Updated title */}
                <h4><i className="fas fa-list"></i> {text.available} ({availableBuses.length})</h4>
                <div className="bus-list">
                  {/* Update loop to use availableBuses and correct fields */}
                  {availableBuses.map(bus => (
                    <div key={bus.number} className={`bus-item ${selectedBus?.number === bus.number ? 'active' : ''}`} onClick={() => trackBus(bus.number)}>
                      <div className="bus-item-header">
                        <div className="bus-number">Bus {bus.number}</div>
                        {/* Removed 'Active Trips' status */}
                      </div>
                      <div className="bus-route-name">{bus.route}</div> 
                      {/* Removed 'Trips' count */}
                    </div>
                  ))}
                </div>
              </div>

              {/* Vehicle Details Card (uses selectedBus.details now) */}
              {selectedBus && selectedBus.details && (
                <div className="vehicle-details-card">
                  <h4>{text.vehicleDetails}</h4>
                  <div className="vehicle-details">
                    <div className="detail-row">
                      <span className="detail-label">Bus Number</span>
                      {/* Use selectedBus.details fields */}
                      <span className="detail-value">{selectedBus.details.busNumber}</span>
                    </div>
                     <div className="detail-row">
                      <span className="detail-label">License Plate</span>
                      <span className="detail-value">{selectedBus.details.licensePlate || 'N/A'}</span> 
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Route</span>
                      <span className="detail-value">{selectedBus.details.startPoint} ⇔ {selectedBus.details.endPoint}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Category</span>
                      <span className="detail-value">{selectedBus.details.category}</span>
                    </div>
                     <div className="detail-row">
                      <span className="detail-label">Status</span>
                      <span className="detail-value">{selectedBus.details.status}</span>
                    </div>
                    {/* Removed 'Active Trips' row */}
                  </div>
                </div>
              )}
            </div>

            {/* Map & List Panel */}
            <div className="content-panel">
              {selectedBus ? (
                <>
                  <div className="view-toggle-bar">
                    {/* Keep view toggle buttons */}
                     <button className={`toggle-btn ${viewType === 'map' ? 'active' : ''}`} onClick={() => setViewType('map')}>
                       <i className="fas fa-map"></i> {text.mapView}
                     </button>
                     <button className={`toggle-btn ${viewType === 'list' ? 'active' : ''}`} onClick={() => setViewType('list')}>
                       <i className="fas fa-list"></i> {text.listView}
                     </button>
                  </div>

                  {viewType === 'map' ? (
                    // Map View: Will show the route shape
                    <div className="map-view">
                      <div ref={mapRef} id="map" style={{width:'100%',height:'500px'}}></div>
                       {/* Updated Legend */}
                       <div className="map-legend" style={{position:'absolute', bottom: '10px', left: '10px', background: 'white', padding: '10px', borderRadius: '5px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)'}}>
                           <h4>Legend</h4>
                           <p><span style={{display:'inline-block', width:'10px', height:'10px', borderRadius:'50%', background:'green', marginRight:'5px'}}></span> Start Point</p>
                           <p><span style={{display:'inline-block', width:'10px', height:'10px', borderRadius:'50%', background:'red', marginRight:'5px'}}></span> End Point</p>
                           <p><span style={{display:'inline-block', width:'20px', height:'5px', background:'#1976D2', marginRight:'5px'}}></span> Route Path</p>
                       </div>
                    </div>
                  ) : (
                    // List View: Show start and end points
                     <div className="list-view-panel">
                       <h4>Route Path</h4>
                       <div className="running-trips"> 
                           <div className="trip-card"> 
                               <div className="trip-header">
                                   <div className="trip-id">Start Point</div>
                               </div>
                               <div className="trip-info">
                                   {/* Use correct field */}
                                   <span className="trip-info-value">{selectedBus?.details?.startPoint || 'N/A'}</span>
                               </div>
                           </div>
                           {/* Placeholder for intermediate stops if added later */}
                            <div style={{textAlign:'center', margin: '20px 0', color: '#999'}}>... Route Path ...</div>
                           <div className="trip-card">
                               <div className="trip-header">
                                   <div className="trip-id">End Point</div>
                               </div>
                               <div className="trip-info">
                                   {/* Use correct field */}
                                   <span className="trip-info-value">{selectedBus?.details?.endPoint || 'N/A'}</span>
                               </div>
                           </div>
                       </div>
                     </div>
                  )}
                </>
              ) : (
                // Empty state (keep as is)
                <div className="empty-state"> 
                  <i className="fas fa-bus"></i>
                  <h3>Select Bus Number</h3>
                  <p>Enter a bus number to view its route path</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TrackBus;











// import React, { useState, useEffect, useRef } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useApp } from '../context/AppContext';
// import { apiService } from '../services/api';
// import '../styles/track-bus.css';

// const TrackBus = () => {
//   const navigate = useNavigate();
//   const { language } = useApp();
//   const [busNumber, setBusNumber] = useState('');
//   const [selectedBus, setSelectedBus] = useState(null);
//   const [runningBuses, setRunningBuses] = useState([]);
//   const [suggestions, setSuggestions] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [viewType, setViewType] = useState('map');
//   const mapRef = useRef(null);
//   const mapInstance = useRef(null);
//   const markers = useRef([]);

//   // Demo data fallback
//   const demoBuses = [
//     { number: '101', route: 'Majestic - Whitefield', trips: [
//       { id: 'T101-1', lat: 12.9716, lng: 77.5946, speed: 35, nextStop: 'Indiranagar', eta: '5 mins', direction: 'Whitefield' }
//     ]},
//     { number: '202', route: 'Shivaji Nagar - Electronic City', trips: [
//       { id: 'T202-1', lat: 12.9867, lng: 77.5960, speed: 38, nextStop: 'Jayanagar', eta: '10 mins', direction: 'Electronic City' }
//     ]}
//   ];

//   useEffect(() => {
//     loadBuses();
//     if (window.google && mapRef.current) initMap();
//   }, []);

//   const loadBuses = async () => {
//     try {
//       setLoading(true);
//       const data = await apiService.getAllRunningBuses();
//       setRunningBuses(data);
//     } catch (error) {
//       console.log('Using demo data');
//       setRunningBuses(demoBuses);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const initMap = () => {
//     if (!mapRef.current || !window.google) return;
//     mapInstance.current = new window.google.maps.Map(mapRef.current, {
//       zoom: 12,
//       center: { lat: 12.9716, lng: 77.5946 }
//     });
//   };

//   const handleSearch = (value) => {
//     setBusNumber(value);
//     if (value.length > 0) {
//       const filtered = runningBuses.filter(bus =>
//         bus.number.toLowerCase().includes(value.toLowerCase()) ||
//         bus.route.toLowerCase().includes(value.toLowerCase())
//       );
//       setSuggestions(filtered);
//     } else {
//       setSuggestions([]);
//     }
//   };

//   const trackBus = async (num) => {
//     const busNum = num || busNumber;
//     if (!busNum) return;

//     try {
//       setLoading(true);
//       let busData;
//       try {
//         busData = await apiService.getBusLocation(busNum);
//       } catch {
//         busData = runningBuses.find(b => b.number.toLowerCase() === busNum.toLowerCase());
//       }

//       if (!busData) {
//         alert(`Bus ${busNum} not found`);
//         return;
//       }

//       setSelectedBus(busData);
//       setSuggestions([]);
//       if (mapInstance.current) displayBusOnMap(busData);
//     } catch (error) {
//       alert('Error tracking bus');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const displayBusOnMap = (bus) => {
//     if (!mapInstance.current || !window.google) return;

//     markers.current.forEach(m => m.setMap(null));
//     markers.current = [];

//     const bounds = new window.google.maps.LatLngBounds();

//     bus.trips.forEach(trip => {
//       const marker = new window.google.maps.Marker({
//         position: { lat: trip.lat, lng: trip.lng },
//         map: mapInstance.current,
//         title: `Bus ${bus.number} - ${trip.id}`,
//         icon: { url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' }
//       });

//       const infoWindow = new window.google.maps.InfoWindow({
//         content: `<div style="padding:10px"><h3 style="color:#d32f2f">Bus ${bus.number}</h3>
//           <p><strong>Speed:</strong> ${trip.speed} km/h</p>
//           <p><strong>Next Stop:</strong> ${trip.nextStop}</p>
//           <p><strong>ETA:</strong> ${trip.eta}</p></div>`
//       });

//       marker.addListener('click', () => infoWindow.open(mapInstance.current, marker));
//       markers.current.push(marker);
//       bounds.extend(marker.getPosition());
//     });

//     if (markers.current.length > 0) mapInstance.current.fitBounds(bounds);
//   };

//   const t = {
//     en: { title: 'Track a Bus', search: 'Search', available: 'Available Buses', active: 'Active', vehicleDetails: 'Vehicle Details', mapView: 'Map View', listView: 'List View' },
//     kn: { title: 'ಬಸ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', search: 'ಹುಡುಕಿ', available: 'ಲಭ್ಯವಿರುವ ಬಸ್‌ಗಳು', active: 'ಸಕ್ರಿಯ', vehicleDetails: 'ವಾಹನ ವಿವರಗಳು', mapView: 'ನಕ್ಷೆ ನೋಟ', listView: 'ಪಟ್ಟಿ ನೋಟ' },
//     hi: { title: 'बस ट्रैक करें', search: 'खोजें', available: 'उपलब्ध बसें', active: 'सक्रिय', vehicleDetails: 'वाहन विवरण', mapView: 'मानचित्र दृश्य', listView: 'सूची दृश्य' }
//   };

//   const text = t[language];

//   return (
//     <div>
//       {/* Header */}
//       <header className="page-header">
//         <div className="page-header-container">
//           <div className="page-header-left">
//             <img src="/assets/bmtc-logo.png" alt="BusFlow" className="header-logo" onClick={() => navigate('/')} onError={e => e.target.style.display='none'} />
//             <h2>{text.title}</h2>
//           </div>
//           <div className="page-header-right">
//             <button className="icon-btn" onClick={() => navigate('/')}><i className="fas fa-home"></i></button>
//           </div>
//         </div>
//       </header>

//       <main className="track-bus-main">
//         <div className="container">
//           <div className="track-layout">
//             {/* Search Panel */}
//             <div className="search-panel">
//               <div className="search-card">
//                 <h3>Select Bus Number</h3>
//                 <div className="form-group">
//                   <div className="input-with-icon">
//                     <i className="fas fa-bus"></i>
//                     <input
//                       type="text"
//                       className="form-control"
//                       placeholder="Enter bus number (e.g., 101)"
//                       value={busNumber}
//                       onChange={e => handleSearch(e.target.value)}
//                     />
//                   </div>
//                   {suggestions.length > 0 && (
//                     <div className="suggestions-dropdown active">
//                       {suggestions.map(bus => (
//                         <div key={bus.number} className="suggestion-item" onClick={() => { setBusNumber(bus.number); trackBus(bus.number); }}>
//                           <i className="fas fa-bus"></i>
//                           <div>
//                             <strong>Bus {bus.number}</strong>
//                             <div style={{fontSize:'0.85rem',color:'#666'}}>{bus.route}</div>
//                           </div>
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//                 <button className="btn btn-primary btn-block" onClick={() => trackBus()}>
//                   <i className="fas fa-search"></i> {text.search}
//                 </button>
//               </div>

//               {/* Bus List */}
//               <div className="bus-list-card">
//                 <h4><i className="fas fa-list"></i> {text.available}</h4>
//                 <div className="bus-list">
//                   {runningBuses.map(bus => (
//                     <div key={bus.number} className={`bus-item ${selectedBus?.number === bus.number ? 'active' : ''}`} onClick={() => trackBus(bus.number)}>
//                       <div className="bus-item-header">
//                         <div className="bus-number">Bus {bus.number}</div>
//                         <div className="bus-status"><span className="status-dot"></span>{bus.trips.length} {text.active}</div>
//                       </div>
//                       <div className="bus-route-name">{bus.route}</div>
//                       <div className="bus-trips"><i className="fas fa-map-marker-alt"></i> {bus.trips.length} trip(s)</div>
//                     </div>
//                   ))}
//                 </div>
//               </div>

//               {/* Vehicle Details */}
//               {selectedBus && (
//                 <div className="vehicle-details-card">
//                   <h4>{text.vehicleDetails}</h4>
//                   <div className="vehicle-details">
//                     <div className="detail-row">
//                       <span className="detail-label">Bus Number</span>
//                       <span className="detail-value">{selectedBus.number}</span>
//                     </div>
//                     <div className="detail-row">
//                       <span className="detail-label">Route</span>
//                       <span className="detail-value">{selectedBus.route}</span>
//                     </div>
//                     <div className="detail-row">
//                       <span className="detail-label">Active Trips</span>
//                       <span className="detail-value">{selectedBus.trips.length}</span>
//                     </div>
//                   </div>
//                 </div>
//               )}
//             </div>

//             {/* Map & List Panel */}
//             <div className="content-panel">
//               {selectedBus ? (
//                 <>
//                   <div className="view-toggle-bar">
//                     <button className={`toggle-btn ${viewType === 'map' ? 'active' : ''}`} onClick={() => setViewType('map')}>
//                       <i className="fas fa-map"></i> {text.mapView}
//                     </button>
//                     <button className={`toggle-btn ${viewType === 'list' ? 'active' : ''}`} onClick={() => setViewType('list')}>
//                       <i className="fas fa-list"></i> {text.listView}
//                     </button>
//                   </div>

//                   {viewType === 'map' ? (
//                     <div className="map-view">
//                       <div ref={mapRef} id="map" style={{width:'100%',height:'500px'}}></div>
//                     </div>
//                   ) : (
//                     <div className="list-view-panel">
//                       <h4>Running Trips</h4>
//                       <div className="running-trips">
//                         {selectedBus.trips.map(trip => (
//                           <div key={trip.id} className="trip-card">
//                             <div className="trip-header">
//                               <div className="trip-id">{trip.id}</div>
//                               <div className="trip-status">Running</div>
//                             </div>
//                             <div className="trip-info">
//                               <div className="trip-info-item">
//                                 <span className="trip-info-label">Speed</span>
//                                 <span className="trip-info-value">{trip.speed} km/h</span>
//                               </div>
//                               <div className="trip-info-item">
//                                 <span className="trip-info-label">Next Stop</span>
//                                 <span className="trip-info-value">{trip.nextStop}</span>
//                               </div>
//                               <div className="trip-info-item">
//                                 <span className="trip-info-label">ETA</span>
//                                 <span className="trip-info-value">{trip.eta}</span>
//                               </div>
//                             </div>
//                           </div>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </>
//               ) : (
//                 <div className="empty-state">
//                   <i className="fas fa-bus"></i>
//                   <h3>Select Bus Number</h3>
//                   <p>Enter a bus number to track its live location</p>
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>
//       </main>
//     </div>
//   );
// };

// export default TrackBus;

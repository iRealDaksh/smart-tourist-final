# ML Police Integration - Critical Alert System

## Overview
This integration connects the ML Monitor system with the Police Dashboard to provide real-time critical alerts when the AI service detects severity level 3 (critical) anomalies. Police officers receive immediate notifications with GPS coordinates displayed on an interactive map.

## System Architecture

```
ESP32 IoT Device → ML Monitor (Port 3000) → AI Service (Port 5000) → Police Dashboard
                                                      ↓
                                              Critical Alert Detection
                                                      ↓
                                              Police Dashboard (Real-time)
```

## Features Implemented

### 1. Real-time ML Alert Monitoring
- **Endpoint**: `/api/police/ml-alerts`
- **Function**: Fetches sensor data from ML monitor and checks for critical severity (level 3)
- **Response**: Returns critical alerts with GPS coordinates and ML detection details
- **Storage**: Critical alerts stored in memory array (no hardcoded values)
- **Deduplication**: Prevents duplicate alerts within 30 seconds

### 2. Police Dashboard Integration
- **Real-time Updates**: Checks for ML alerts every 10 seconds
- **Visual Notifications**: Critical alert popups with sound alerts
- **Map Integration**: GPS coordinates displayed on interactive heat map
- **Alert Management**: Police can acknowledge critical alerts

### 3. GPS Location Storage & Display
- **Location Storage**: GPS coordinates stored with each critical alert
- **Map Markers**: Special markers for ML critical alerts with pulsing animation
- **Heat Map**: Critical alerts shown as maximum intensity points
- **Interactive Popups**: Click markers for detailed alert information
- **Alert Types**: Shows specific ML detection types (ISO_ANOMALY, LSTM_ANOMALY, etc.)
- **Vital Signs**: Displays SpO2 and heart rate status in popups

## API Endpoints

### Police ML Alerts
```http
GET /api/police/ml-alerts
Authorization: Bearer <police_token>
```

**Response:**
```json
[
  {
    "id": "ml-1234567890",
    "type": "ml-critical",
    "severity": "critical",
    "status": "active",
    "timestamp": "2024-01-15T10:30:00Z",
    "location": {
      "latitude": 28.6129,
      "longitude": 77.2295
    },
    "tourist": {
      "digitalId": "ESP32_001",
      "profile": {
        "firstName": "IoT",
        "lastName": "Device"
      }
    },
    "message": "Critical ML Alert: ML_ISO_ANOMALY,ML_LSTM_ANOMALY",
    "mlData": {
      "alertType": "ML_ISO_ANOMALY,ML_LSTM_ANOMALY",
      "detectedBy": "IsolationForest,LSTM",
      "severity": 3,
      "predictions": {
        "isolation_forest": true,
        "lstm_autoencoder": true
      },
      "vitalStatus": {
        "spo2": 95,
        "heart_rate": 120,
        "spo2_normal": true,
        "hr_normal": true
      }
    }
  }
]
```

## Police Dashboard Features

### 1. Critical Alert Notifications
- **Visual Alert**: Red notification popup in top-right corner
- **Sound Alert**: Audio notification for critical alerts
- **Auto-dismiss**: Notifications auto-remove after 10 seconds
- **Alert Details**: Shows device ID, location, alert type, and timestamp

### 2. Map Integration
- **Heat Map**: Critical alerts shown as maximum intensity (1.0)
- **Special Markers**: Pulsing red markers for ML critical alerts
- **Interactive Popups**: Click markers for detailed information
- **GPS Coordinates**: Exact location display with 4 decimal precision

### 3. Alert Management
- **Real-time Updates**: Dashboard checks for new alerts every 10 seconds
- **Alert Acknowledgment**: Police can acknowledge critical alerts
- **Status Tracking**: Alerts show as active/acknowledged
- **History**: Alert history maintained in dashboard

## CSS Styling

### Critical Alert Markers
```css
.critical-alert-marker {
    background: #dc3545;
    color: white;
    border-radius: 50%;
    animation: pulse-critical 1s infinite;
    box-shadow: 0 0 20px rgba(220, 53, 69, 0.8);
}
```

### ML Alert Items
```css
.ml-alert-item {
    border-left: 4px solid #dc3545 !important;
    background: rgba(220, 53, 69, 0.1) !important;
    animation: pulse-ml-alert 2s infinite;
}
```

## Testing

### Test Scripts
Run the integration tests:
```bash
# Test ML Police Integration
node test-ml-police-integration.js

# Test Critical Alerts
node test-critical-alerts.js

# Test Constant Location Alerts
node test-constant-location-alerts.js
```

### Manual Testing
1. **Start Services**:
   ```bash
   # Terminal 1: Start AI Service
   cd track_and_trail_mainday
   python ai_service.py

   # Terminal 2: Start Frontend
   cd track_and_trail_mainday/frontend
   npm start

   # Terminal 3: Start ML Monitor
   cd track_and_trail_mainday
   node start-ml-system.bat
   ```

2. **Access Police Dashboard**:
   - URL: `http://localhost:3000/police/dashboard`
   - Login with police credentials
   - Monitor for critical alerts

3. **Trigger Critical Alert**:
   - Ensure AI service detects severity level 3
   - Check police dashboard for immediate notification
   - Verify GPS coordinates on map

## Configuration

### Alert Thresholds
- **Critical Severity**: Level 3 (highest)
- **Check Interval**: 10 seconds
- **Notification Duration**: 10 seconds
- **Sound Alert**: 800Hz tone for 0.5 seconds

### GPS Precision
- **Display Format**: 4 decimal places
- **Coordinate System**: WGS84 (latitude, longitude)
- **Map Center**: Chennai (13.0843, 80.2705)
- **Constant Location**: All critical alerts use fixed GPS coordinates (13.0843° N, 80.2705° E)

## Troubleshooting

### Common Issues

1. **No ML Alerts Appearing**:
   - Check AI service is running on port 5000
   - Verify ML monitor is running on port 3000
   - Ensure sensor data is being generated

2. **GPS Coordinates Not Showing**:
   - Verify sensor data includes GPS information
   - Check ML monitor API response
   - Ensure map is properly initialized

3. **Sound Alerts Not Working**:
   - Check browser audio permissions
   - Verify Web Audio API support
   - Test with different browsers

### Debug Steps
1. Check browser console for errors
2. Verify API endpoints are accessible
3. Test ML prediction manually
4. Check police authentication
5. Verify socket connections

## Security Considerations

- **Authentication**: Police dashboard requires valid JWT token
- **API Access**: ML alerts endpoint protected by police authentication
- **Data Privacy**: GPS coordinates only accessible to authorized police
- **Rate Limiting**: Alert checks limited to every 10 seconds

## Performance Notes

- **Real-time Updates**: 10-second intervals for optimal performance
- **Memory Management**: Alert history limited to 50 items
- **Map Performance**: Markers cleared and recreated on updates
- **Network Efficiency**: Only critical alerts (severity 3) trigger notifications

## Future Enhancements

1. **Push Notifications**: Browser push notifications for critical alerts
2. **Alert Escalation**: Automatic escalation for unacknowledged alerts
3. **Historical Analysis**: Alert trend analysis and reporting
4. **Mobile Support**: Mobile-optimized police dashboard
5. **Integration**: Integration with emergency services dispatch systems

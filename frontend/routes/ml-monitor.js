const express = require('express');
const router = express.Router();
const axios = require('axios');

// ML Monitoring Dashboard Route
router.get('/ml-monitor', (req, res) => {
  res.render('ml-monitor/dashboard', { 
    title: 'ML Anomaly Detection Monitor - STTSE', 
    page: 'ml-monitor' 
  });
});

// API endpoint to fetch real-time sensor data
router.get('/api/sensor-data', async (req, res) => {
  try {
    const response = await axios.get('http://10.60.39.9:3002/api/sensor-data');
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching sensor data:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch sensor data',
      message: error.message 
    });
  }
});

// API endpoint to get ML predictions
router.post('/api/ml-predict', async (req, res) => {
  try {
    const sensorData = req.body;
    
    // Transform sensor data to match AI service format
    const mlInput = {
      person_id: sensorData.device_id || 'ESP32_001',
      lat: sensorData.gps.latitude,
      lon: sensorData.gps.longitude,
      accel_x: sensorData.accelerometer.x,
      accel_y: sensorData.accelerometer.y,
      accel_z: sensorData.accelerometer.z,
      gyro_x: sensorData.gyroscope.x,
      gyro_y: sensorData.gyroscope.y,
      gyro_z: sensorData.gyroscope.z,
      spo2: sensorData.spo2,
      heart_rate: sensorData.heart_rate
    };

    // Call AI service
    const aiResponse = await axios.post('http://localhost:5000/detect', mlInput);
    res.json(aiResponse.data);
  } catch (error) {
    console.error('Error getting ML prediction:', error.message);
    res.status(500).json({ 
      error: 'Failed to get ML prediction',
      message: error.message 
    });
  }
});

// API endpoint to get AI service health
router.get('/api/ml-health', async (req, res) => {
  try {
    const response = await axios.get('http://localhost:5000/health');
    res.json(response.data);
  } catch (error) {
    console.error('Error checking AI service health:', error.message);
    res.status(500).json({ 
      error: 'AI service unavailable',
      message: error.message 
    });
  }
});

module.exports = router;

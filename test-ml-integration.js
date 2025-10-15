#!/usr/bin/env node
/**
 * Test script for ML Integration
 * Tests the complete ML pipeline with real sensor data
 */

const axios = require('axios');

const SENSOR_API_URL = 'http://10.60.39.9:3002/api/sensor-data';
const AI_SERVICE_URL = 'http://localhost:5000';
const FRONTEND_URL = 'http://localhost:3000';

async function testMLIntegration() {
    console.log('🧪 Testing ML Integration...\n');

    try {
        // Test 1: Check AI Service Health
        console.log('1. Testing AI Service Health...');
        try {
            const aiHealth = await axios.get(`${AI_SERVICE_URL}/health`);
            console.log('   ✅ AI Service is healthy');
            console.log('   📊 Models loaded:', aiHealth.data.models_loaded);
        } catch (error) {
            console.log('   ❌ AI Service not available:', error.message);
            console.log('   💡 Make sure to run: python ai_service.py');
            return;
        }

        // Test 2: Fetch Real Sensor Data
        console.log('\n2. Testing Sensor Data Fetch...');
        try {
            const sensorData = await axios.get(SENSOR_API_URL);
            console.log('   ✅ Sensor data fetched successfully');
            console.log('   📊 Heart Rate:', sensorData.data.heart_rate);
            console.log('   📊 SpO2:', sensorData.data.spo2);
            console.log('   📊 GPS:', `${sensorData.data.gps.latitude}, ${sensorData.data.gps.longitude}`);
        } catch (error) {
            console.log('   ❌ Sensor data fetch failed:', error.message);
            console.log('   💡 Make sure sensor API is running on http://10.60.39.9:3002');
            return;
        }

        // Test 3: Test ML Prediction
        console.log('\n3. Testing ML Prediction...');
        try {
            const sensorData = await axios.get(SENSOR_API_URL);
            const mlInput = {
                person_id: sensorData.data.device_id || 'ESP32_001',
                lat: sensorData.data.gps.latitude,
                lon: sensorData.data.gps.longitude,
                accel_x: sensorData.data.accelerometer.x,
                accel_y: sensorData.data.accelerometer.y,
                accel_z: sensorData.data.accelerometer.z,
                gyro_x: sensorData.data.gyroscope.x,
                gyro_y: sensorData.data.gyroscope.y,
                gyro_z: sensorData.data.gyroscope.z,
                spo2: sensorData.data.spo2,
                heart_rate: sensorData.data.heart_rate
            };

            const prediction = await axios.post(`${AI_SERVICE_URL}/detect`, mlInput);
            console.log('   ✅ ML Prediction successful');
            console.log('   📊 Severity:', prediction.data.severity);
            console.log('   📊 Alert Type:', prediction.data.alert_type);
            console.log('   📊 Detected By:', prediction.data.detected_by);
        } catch (error) {
            console.log('   ❌ ML Prediction failed:', error.message);
            return;
        }

        // Test 4: Test Frontend Integration
        console.log('\n4. Testing Frontend Integration...');
        try {
            const frontendHealth = await axios.get(`${FRONTEND_URL}/api/health`);
            console.log('   ✅ Frontend is running');
        } catch (error) {
            console.log('   ❌ Frontend not available:', error.message);
            console.log('   💡 Make sure to run: npm start in frontend directory');
            return;
        }

        // Test 5: Test ML Monitor Route
        console.log('\n5. Testing ML Monitor Route...');
        try {
            const mlMonitor = await axios.get(`${FRONTEND_URL}/ml-monitor`);
            console.log('   ✅ ML Monitor page accessible');
        } catch (error) {
            console.log('   ❌ ML Monitor page not accessible:', error.message);
            return;
        }

        console.log('\n🎉 All tests passed! ML Integration is working correctly!');
        console.log('\n📋 Next Steps:');
        console.log('   1. Open http://localhost:3000/ml-monitor in your browser');
        console.log('   2. Click "Start Monitoring" to begin real-time ML analysis');
        console.log('   3. Monitor the dashboard for anomalies and alerts');

    } catch (error) {
        console.error('\n❌ Integration test failed:', error.message);
        console.log('\n🔧 Troubleshooting:');
        console.log('   1. Make sure all services are running:');
        console.log('      - AI Service: python ai_service.py');
        console.log('      - Frontend: npm start (in frontend directory)');
        console.log('      - Sensor API: http://10.60.39.9:3002');
        console.log('   2. Check that all model files are present:');
        console.log('      - iso_pipeline.pkl');
        console.log('      - lstm_autoencoder (1).keras');
        console.log('      - lstm_scaler.pkl');
        console.log('      - lstm_threshold.pkl');
    }
}

// Run the test
if (require.main === module) {
    testMLIntegration();
}

module.exports = { testMLIntegration };

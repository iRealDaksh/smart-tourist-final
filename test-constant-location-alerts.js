const axios = require('axios');

// Test script to simulate critical alerts with constant GPS location
async function testConstantLocationAlerts() {
    console.log('🚨 Testing Critical Alerts with Constant GPS Location...\n');

    const ML_MONITOR_URL = 'http://localhost:3000';
    const AI_SERVICE_URL = 'http://localhost:5000';

    try {
        // Test 1: Check if services are running
        console.log('1. Checking services...');
        
        try {
            await axios.get(`${ML_MONITOR_URL}/api/sensor-data`);
            console.log('   ✅ ML Monitor is running');
        } catch (error) {
            console.log('   ❌ ML Monitor not available');
            return;
        }

        try {
            await axios.get(`${AI_SERVICE_URL}/health`);
            console.log('   ✅ AI Service is running');
        } catch (error) {
            console.log('   ❌ AI Service not available');
            return;
        }

        // Test 2: Simulate critical sensor data with constant GPS location
        console.log('\n2. Simulating critical sensor data with constant GPS...');
        
        const criticalSensorData = {
            device_id: 'ESP32_CONSTANT_001',
            gps: {
                latitude: 13.0843, // Constant GPS location as requested
                longitude: 80.2705
            },
            accelerometer: {
                x: 15.5, // High acceleration (normal is 0-2)
                y: 12.3,
                z: 18.7
            },
            gyroscope: {
                x: 5.2,
                y: 7.8,
                z: 9.1
            },
            spo2: 75, // Low SpO2 (critical)
            heart_rate: 180 // High heart rate (critical)
        };

        console.log('   📊 Simulated data with constant GPS:');
        console.log(`      Device: ${criticalSensorData.device_id}`);
        console.log(`      GPS Location: ${criticalSensorData.gps.latitude}° N, ${criticalSensorData.gps.longitude}° E`);
        console.log(`      SpO2: ${criticalSensorData.spo2}% (Critical)`);
        console.log(`      Heart Rate: ${criticalSensorData.heart_rate} BPM (Critical)`);

        // Test 3: Get ML prediction
        console.log('\n3. Getting ML prediction...');
        
        const mlResponse = await axios.post(`${ML_MONITOR_URL}/api/ml-predict`, criticalSensorData);
        const mlData = mlResponse.data;
        
        console.log('   📊 ML Prediction Result:');
        console.log(`      Severity: ${mlData.severity}`);
        console.log(`      Alert Type: ${mlData.alert_type}`);
        console.log(`      Detected By: ${mlData.detected_by}`);
        console.log(`      GPS Location: ${mlData.lat}, ${mlData.lon}`);
        
        if (mlData.severity === 3) {
            console.log('   🚨 CRITICAL ALERT DETECTED!');
            console.log(`   📍 Constant Location: ${mlData.lat}, ${mlData.lon}`);
        } else {
            console.log('   ℹ️  No critical alert (severity < 3)');
        }

        // Test 4: Test Police Dashboard Integration
        console.log('\n4. Testing Police Dashboard Integration...');
        
        try {
            const policeResponse = await axios.get(`${ML_MONITOR_URL}/api/police/ml-alerts`);
            console.log('   ✅ Police ML alerts endpoint accessible');
            console.log(`   📊 Active alerts: ${policeResponse.data.length}`);
            
            if (policeResponse.data.length > 0) {
                console.log('   🚨 Critical alerts found:');
                policeResponse.data.forEach((alert, index) => {
                    console.log(`      ${index + 1}. Device: ${alert.tourist.digitalId}`);
                    console.log(`         Alert Type: ${alert.mlData?.alertType}`);
                    console.log(`         Location: ${alert.location.latitude}, ${alert.location.longitude}`);
                    console.log(`         Time: ${new Date(alert.timestamp).toLocaleString()}`);
                });
            }
        } catch (error) {
            console.log('   ❌ Police dashboard not accessible:', error.message);
            console.log('   💡 Make sure to login to police dashboard first');
        }

        // Test 5: Test ML Alert History
        console.log('\n5. Testing ML Alert History...');
        
        try {
            const historyResponse = await axios.get(`${ML_MONITOR_URL}/api/police/ml-alert-history`);
            console.log('   ✅ ML Alert History endpoint accessible');
            console.log(`   📊 Alert history count: ${historyResponse.data.length}`);
            
            if (historyResponse.data.length > 0) {
                console.log('   📋 Alert History:');
                historyResponse.data.slice(0, 3).forEach((alert, index) => {
                    console.log(`      ${index + 1}. ${alert.message}`);
                    console.log(`         Time: ${new Date(alert.timestamp).toLocaleString()}`);
                    console.log(`         Location: ${alert.location.latitude}, ${alert.location.longitude}`);
                    console.log(`         Status: ${alert.status}`);
                });
            }
        } catch (error) {
            console.log('   ❌ ML Alert History not accessible:', error.message);
        }

        console.log('\n🎉 Constant Location Alert Test Complete!');
        console.log('\n📋 Next Steps:');
        console.log('   1. Open Police Dashboard: http://localhost:3000/police/dashboard');
        console.log('   2. Login with police credentials');
        console.log('   3. Click "Refresh ML Alerts" to see alert history');
        console.log('   4. Check map for GPS markers at constant location');
        console.log('   5. Test alert acknowledgment');

        console.log('\n📍 Constant GPS Location: 13.0843° N, 80.2705° E');
        console.log('   This location will be used for all critical alerts');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Run the test
testConstantLocationAlerts();

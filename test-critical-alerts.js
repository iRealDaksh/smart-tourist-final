const axios = require('axios');

// Test script to simulate critical ML alerts
async function testCriticalAlerts() {
    console.log('🚨 Testing Critical ML Alerts...\n');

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

        // Test 2: Simulate critical sensor data
        console.log('\n2. Simulating critical sensor data...');
        
        const criticalSensorData = {
            device_id: 'ESP32_TEST_001',
            gps: {
                latitude: 28.6129 + (Math.random() - 0.5) * 0.01, // Random location near Delhi
                longitude: 77.2295 + (Math.random() - 0.5) * 0.01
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

        console.log('   📊 Simulated data:', {
            device: criticalSensorData.device_id,
            location: `${criticalSensorData.gps.latitude.toFixed(4)}, ${criticalSensorData.gps.longitude.toFixed(4)}`,
            spo2: criticalSensorData.spo2,
            heart_rate: criticalSensorData.heart_rate
        });

        // Test 3: Get ML prediction
        console.log('\n3. Getting ML prediction...');
        
        const mlResponse = await axios.post(`${ML_MONITOR_URL}/api/ml-predict`, criticalSensorData);
        const mlData = mlResponse.data;
        
        console.log('   📊 ML Prediction Result:');
        console.log(`      Severity: ${mlData.severity}`);
        console.log(`      Alert Type: ${mlData.alert_type}`);
        console.log(`      Detected By: ${mlData.detected_by}`);
        console.log(`      Predictions: ${JSON.stringify(mlData.ml_predictions)}`);
        
        if (mlData.severity === 3) {
            console.log('   🚨 CRITICAL ALERT DETECTED!');
            console.log('   📍 Location:', `${mlData.lat}, ${mlData.lon}`);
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
                    console.log(`         Location: ${alert.location.latitude.toFixed(4)}, ${alert.location.longitude.toFixed(4)}`);
                    console.log(`         Time: ${new Date(alert.timestamp).toLocaleString()}`);
                });
            }
        } catch (error) {
            console.log('   ❌ Police dashboard not accessible:', error.message);
            console.log('   💡 Make sure to login to police dashboard first');
        }

        console.log('\n🎉 Critical Alert Test Complete!');
        console.log('\n📋 Next Steps:');
        console.log('   1. Open Police Dashboard: http://localhost:3000/police/dashboard');
        console.log('   2. Login with police credentials');
        console.log('   3. Watch for critical alerts in real-time');
        console.log('   4. Check map for GPS markers');
        console.log('   5. Test alert acknowledgment');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Run the test
testCriticalAlerts();

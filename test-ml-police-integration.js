const axios = require('axios');

// Test ML Police Integration
async function testMLPoliceIntegration() {
    console.log('🚨 Testing ML Police Integration...\n');

    const ML_MONITOR_URL = 'http://localhost:3000';
    const POLICE_API_URL = 'http://localhost:3000/api/police';
    const AI_SERVICE_URL = 'http://localhost:5000';

    try {
        // Test 1: Check ML Monitor API
        console.log('1. Testing ML Monitor API...');
        try {
            const sensorResponse = await axios.get(`${ML_MONITOR_URL}/api/sensor-data`);
            console.log('   ✅ ML Monitor sensor data available');
            console.log('   📊 GPS Location:', sensorResponse.data.gps);
            console.log('   📊 Device ID:', sensorResponse.data.device_id);
        } catch (error) {
            console.log('   ❌ ML Monitor not available:', error.message);
            console.log('   💡 Make sure ML monitor is running on port 3000');
            return;
        }

        // Test 2: Check AI Service
        console.log('\n2. Testing AI Service...');
        try {
            const aiResponse = await axios.get(`${AI_SERVICE_URL}/health`);
            console.log('   ✅ AI Service is healthy');
            console.log('   📊 Models loaded:', aiResponse.data.models_loaded);
        } catch (error) {
            console.log('   ❌ AI Service not available:', error.message);
            console.log('   💡 Make sure AI service is running on port 5000');
            return;
        }

        // Test 3: Test ML Prediction
        console.log('\n3. Testing ML Prediction...');
        try {
            const sensorData = await axios.get(`${ML_MONITOR_URL}/api/sensor-data`);
            const mlResponse = await axios.post(`${ML_MONITOR_URL}/api/ml-predict`, sensorData.data);
            
            console.log('   ✅ ML Prediction successful');
            console.log('   📊 Severity:', mlResponse.data.severity);
            console.log('   📊 Alert Type:', mlResponse.data.alert_type);
            console.log('   📊 Detected By:', mlResponse.data.detected_by);
            
            if (mlResponse.data.severity === 3) {
                console.log('   🚨 CRITICAL ALERT DETECTED!');
            }
        } catch (error) {
            console.log('   ❌ ML Prediction failed:', error.message);
            return;
        }

        // Test 4: Test Police ML Alerts Endpoint
        console.log('\n4. Testing Police ML Alerts Endpoint...');
        try {
            const policeResponse = await axios.get(`${POLICE_API_URL}/ml-alerts`);
            console.log('   ✅ Police ML alerts endpoint working');
            console.log('   📊 Alerts returned:', policeResponse.data.length);
            
            if (policeResponse.data.length > 0) {
                console.log('   🚨 Critical alerts found:');
                policeResponse.data.forEach(alert => {
                    console.log(`      - Device: ${alert.tourist.digitalId}`);
                    console.log(`      - Location: ${alert.location.latitude}, ${alert.location.longitude}`);
                    console.log(`      - Alert Type: ${alert.mlData?.alertType}`);
                });
            } else {
                console.log('   ℹ️  No critical alerts at the moment');
            }
        } catch (error) {
            console.log('   ❌ Police ML alerts endpoint failed:', error.message);
            return;
        }

        // Test 5: Test Police Dashboard Access
        console.log('\n5. Testing Police Dashboard Access...');
        try {
            const dashboardResponse = await axios.get(`${ML_MONITOR_URL}/police/dashboard`);
            console.log('   ✅ Police dashboard accessible');
        } catch (error) {
            console.log('   ❌ Police dashboard not accessible:', error.message);
            console.log('   💡 Make sure frontend server is running');
            return;
        }

        console.log('\n🎉 All tests passed! ML Police Integration is working correctly.');
        console.log('\n📋 Integration Summary:');
        console.log('   ✅ ML Monitor API: Working');
        console.log('   ✅ AI Service: Working');
        console.log('   ✅ ML Predictions: Working');
        console.log('   ✅ Police ML Alerts: Working');
        console.log('   ✅ Police Dashboard: Accessible');
        
        console.log('\n🔧 How to use:');
        console.log('   1. Open Police Dashboard: http://localhost:3000/police/dashboard');
        console.log('   2. Login with police credentials');
        console.log('   3. Critical ML alerts will appear automatically');
        console.log('   4. Alerts show on the map with GPS coordinates');
        console.log('   5. Police can acknowledge alerts');

    } catch (error) {
        console.error('❌ Integration test failed:', error.message);
    }
}

// Run the test
testMLPoliceIntegration();

// ML Monitor Dashboard JavaScript
class MLMonitor {
    constructor() {
        this.isMonitoring = false;
        this.monitoringInterval = null;
        this.socket = null;
        this.charts = {};
        this.alertHistory = [];
        this.dataHistory = {
            heartRate: [],
            spo2: [],
            accelX: [],
            accelY: [],
            accelZ: [],
            timestamps: []
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeCharts();
        this.checkAIServiceHealth();
        this.setupSocketConnection();
    }

    setupEventListeners() {
        document.getElementById('start-monitoring').addEventListener('click', () => this.startMonitoring());
        document.getElementById('stop-monitoring').addEventListener('click', () => this.stopMonitoring());
        document.getElementById('test-connection').addEventListener('click', () => this.testConnection());
        document.getElementById('clear-alerts').addEventListener('click', () => this.clearAlerts());
    }

    async checkAIServiceHealth() {
        try {
            const response = await fetch('/api/ml-health');
            const data = await response.json();
            
            if (data.status === 'healthy') {
                this.updateAIStatus('connected');
                this.updateModelStatus(data.models_loaded);
            } else {
                this.updateAIStatus('disconnected');
            }
        } catch (error) {
            console.error('AI service health check failed:', error);
            this.updateAIStatus('disconnected');
        }
    }

    updateAIStatus(status) {
        const statusElement = document.getElementById('ai-status');
        statusElement.textContent = status;
        statusElement.className = `status-badge ${status}`;
    }

    updateModelStatus(models) {
        const modelStatuses = {
            'iso-status': models.isolation_forest ? 'loaded' : 'error',
            'lstm-status': models.lstm_autoencoder ? 'loaded' : 'error',
            'scaler-status': models.lstm_scaler ? 'loaded' : 'error',
            'threshold-status': models.lstm_threshold ? 'loaded' : 'error'
        };

        Object.entries(modelStatuses).forEach(([id, status]) => {
            const element = document.getElementById(id);
            element.textContent = status;
            element.className = `model-status-badge ${status}`;
        });
    }

    setupSocketConnection() {
        // Initialize socket connection for real-time updates
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.updateSensorStatus('connected');
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.updateSensorStatus('disconnected');
        });

        this.socket.on('ml-alert', (data) => {
            this.handleMLAlert(data);
        });
    }

    updateSensorStatus(status) {
        const statusElement = document.getElementById('sensor-status');
        statusElement.textContent = status;
        statusElement.className = `status-badge ${status}`;
    }

    async startMonitoring() {
        if (this.isMonitoring) return;

        this.isMonitoring = true;
        document.getElementById('start-monitoring').disabled = true;
        document.getElementById('stop-monitoring').disabled = false;

        // Start fetching data every 5 seconds
        this.monitoringInterval = setInterval(() => {
            this.fetchSensorData();
        }, 5000);

        // Initial fetch
        this.fetchSensorData();
        
        console.log('ML monitoring started');
    }

    stopMonitoring() {
        if (!this.isMonitoring) return;

        this.isMonitoring = false;
        document.getElementById('start-monitoring').disabled = false;
        document.getElementById('stop-monitoring').disabled = true;

        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }

        console.log('ML monitoring stopped');
    }

    async fetchSensorData() {
        try {
            // Fetch sensor data from your API
            const response = await fetch('/api/sensor-data');
            const sensorData = await response.json();
            
            if (response.ok) {
                this.updateSensorDisplay(sensorData);
                this.updateSensorStatus('connected');
                this.updateLastUpdate();
                
                // Get ML prediction
                await this.getMLPrediction(sensorData);
            } else {
                throw new Error('Failed to fetch sensor data');
            }
        } catch (error) {
            console.error('Error fetching sensor data:', error);
            this.updateSensorStatus('disconnected');
        }
    }

    updateSensorDisplay(data) {
        // Update sensor values
        document.getElementById('heart-rate').textContent = data.heart_rate || '--';
        document.getElementById('spo2').textContent = data.spo2 || '--';
        document.getElementById('accel-x').textContent = data.accelerometer?.x?.toFixed(3) || '--';
        document.getElementById('accel-y').textContent = data.accelerometer?.y?.toFixed(3) || '--';
        document.getElementById('accel-z').textContent = data.accelerometer?.z?.toFixed(3) || '--';
        
        const gpsLocation = `${data.gps?.latitude?.toFixed(4) || '--'}, ${data.gps?.longitude?.toFixed(4) || '--'}`;
        document.getElementById('gps-location').textContent = gpsLocation;

        // Add animation effect
        this.addUpdateAnimation();
    }

    addUpdateAnimation() {
        const elements = document.querySelectorAll('.sensor-value');
        elements.forEach(el => {
            el.classList.add('updating');
            setTimeout(() => el.classList.remove('updating'), 500);
        });
    }

    async getMLPrediction(sensorData) {
        try {
            const response = await fetch('/api/ml-predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(sensorData)
            });

            if (response.ok) {
                const prediction = await response.json();
                this.updateMLPredictions(prediction);
                this.updateCharts(sensorData);
                
                // Check for alerts
                if (prediction.severity > 0) {
                    this.handleMLAlert(prediction);
                }
            }
        } catch (error) {
            console.error('Error getting ML prediction:', error);
        }
    }

    updateMLPredictions(prediction) {
        // Update severity
        const severityElement = document.getElementById('severity');
        const severityLevels = ['normal', 'medium', 'high', 'critical'];
        const severityLevel = severityLevels[prediction.severity] || 'normal';
        severityElement.textContent = severityLevel;
        severityElement.className = `severity-badge ${severityLevel}`;

        // Update ML model predictions
        const isoForestElement = document.getElementById('iso-forest');
        isoForestElement.textContent = prediction.ml_predictions?.isolation_forest ? 'Anomaly' : 'Normal';
        isoForestElement.className = `prediction-value ${prediction.ml_predictions?.isolation_forest ? 'anomaly' : 'normal'}`;

        const lstmElement = document.getElementById('lstm-pred');
        lstmElement.textContent = prediction.ml_predictions?.lstm_autoencoder ? 'Anomaly' : 'Normal';
        lstmElement.className = `prediction-value ${prediction.ml_predictions?.lstm_autoencoder ? 'anomaly' : 'normal'}`;

        // Update alert types
        const alertTypesElement = document.getElementById('alert-types');
        alertTypesElement.textContent = prediction.alert_type || 'None';
    }

    handleMLAlert(alertData) {
        const alert = {
            timestamp: new Date().toLocaleString(),
            severity: alertData.severity,
            alertType: alertData.alert_type,
            detectedBy: alertData.detected_by,
            message: this.generateAlertMessage(alertData)
        };

        this.alertHistory.unshift(alert);
        
        // Keep only last 50 alerts
        if (this.alertHistory.length > 50) {
            this.alertHistory = this.alertHistory.slice(0, 50);
        }

        this.updateAlertsDisplay();
        
        // Emit socket event for real-time notifications
        if (this.socket) {
            this.socket.emit('ml-alert', alert);
        }
    }

    generateAlertMessage(alertData) {
        const severityLevels = ['Normal', 'Medium Risk', 'High Risk', 'Critical Risk'];
        const severity = severityLevels[alertData.severity] || 'Unknown';
        
        return `${severity} detected: ${alertData.alert_type || 'Unknown anomaly'}`;
    }

    updateAlertsDisplay() {
        const alertsList = document.getElementById('alerts-list');
        
        if (this.alertHistory.length === 0) {
            alertsList.innerHTML = '<div class="no-alerts">No alerts detected</div>';
            return;
        }

        alertsList.innerHTML = this.alertHistory.map(alert => `
            <div class="alert-item ${this.getSeverityClass(alert.severity)}">
                <div class="alert-time">${alert.timestamp}</div>
                <div class="alert-message">${alert.message}</div>
                <div class="alert-details">Detected by: ${alert.detectedBy || 'Unknown'}</div>
            </div>
        `).join('');
    }

    getSeverityClass(severity) {
        const classes = ['normal', 'medium', 'high', 'critical'];
        return classes[severity] || 'normal';
    }

    updateCharts(sensorData) {
        const now = new Date();
        const timestamp = now.toLocaleTimeString();
        
        // Update data history
        this.dataHistory.heartRate.push(sensorData.heart_rate || 0);
        this.dataHistory.spo2.push(sensorData.spo2 || 0);
        this.dataHistory.accelX.push(sensorData.accelerometer?.x || 0);
        this.dataHistory.accelY.push(sensorData.accelerometer?.y || 0);
        this.dataHistory.accelZ.push(sensorData.accelerometer?.z || 0);
        this.dataHistory.timestamps.push(timestamp);

        // Keep only last 20 data points
        const maxPoints = 20;
        Object.keys(this.dataHistory).forEach(key => {
            if (this.dataHistory[key].length > maxPoints) {
                this.dataHistory[key] = this.dataHistory[key].slice(-maxPoints);
            }
        });

        // Update charts
        this.updateVitalsChart();
        this.updateAccelChart();
    }

    updateVitalsChart() {
        if (!this.charts.vitals) return;

        this.charts.vitals.data.labels = this.dataHistory.timestamps;
        this.charts.vitals.data.datasets[0].data = this.dataHistory.heartRate;
        this.charts.vitals.data.datasets[1].data = this.dataHistory.spo2;
        this.charts.vitals.update();
    }

    updateAccelChart() {
        if (!this.charts.accel) return;

        this.charts.accel.data.labels = this.dataHistory.timestamps;
        this.charts.accel.data.datasets[0].data = this.dataHistory.accelX;
        this.charts.accel.data.datasets[1].data = this.dataHistory.accelY;
        this.charts.accel.data.datasets[2].data = this.dataHistory.accelZ;
        this.charts.accel.update();
    }

    initializeCharts() {
        // Initialize Vitals Chart
        const vitalsCtx = document.getElementById('vitalsChart').getContext('2d');
        this.charts.vitals = new Chart(vitalsCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Heart Rate (BPM)',
                    data: [],
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                }, {
                    label: 'SpO2 (%)',
                    data: [],
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });

        // Initialize Acceleration Chart
        const accelCtx = document.getElementById('accelChart').getContext('2d');
        this.charts.accel = new Chart(accelCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'X-Axis',
                    data: [],
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Y-Axis',
                    data: [],
                    borderColor: '#27ae60',
                    backgroundColor: 'rgba(39, 174, 96, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Z-Axis',
                    data: [],
                    borderColor: '#f39c12',
                    backgroundColor: 'rgba(243, 156, 18, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });
    }

    async testConnection() {
        try {
            // Test sensor data connection
            const sensorResponse = await fetch('/api/sensor-data');
            const sensorData = await sensorResponse.json();
            
            // Test ML prediction
            const mlResponse = await fetch('/api/ml-predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(sensorData)
            });
            
            if (sensorResponse.ok && mlResponse.ok) {
                alert('✅ All connections working! Sensor data and ML predictions are available.');
            } else {
                alert('❌ Connection test failed. Check console for details.');
            }
        } catch (error) {
            console.error('Connection test failed:', error);
            alert('❌ Connection test failed: ' + error.message);
        }
    }

    clearAlerts() {
        this.alertHistory = [];
        this.updateAlertsDisplay();
        console.log('Alerts cleared');
    }

    updateLastUpdate() {
        const now = new Date();
        document.getElementById('last-update').textContent = now.toLocaleTimeString();
    }
}

// Initialize the ML Monitor when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.mlMonitor = new MLMonitor();
});

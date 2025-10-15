#!/usr/bin/env python3
"""
AI Anomaly Detection Service for Smart Tourist Safety System
Loads and uses pre-trained models for real-time anomaly detection
"""

import pickle
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from datetime import datetime
import logging
import os
from collections import deque
import threading
import time

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

class AnomalyDetectionService:
    def __init__(self):  # ✅ fixed
        self.iso_pipeline = None
        self.lstm_model = None
        self.lstm_scaler = None
        self.lstm_threshold = None
        self.user_sequences = {}  # Store sequences for each user for LSTM
        self.sequence_length = 30  # Number of time steps for LSTM
        self.iso_threshold = -0.2  # ✅ added threshold
        self.load_models()
        
        # Chennai geofencing zones (high-risk areas)
        self.chennai_unsafe_zones = [
            {
                'name': 'Chennai Central Railway Station - High Crime Area',
                'lat': 13.0827, 'lon': 80.2707,
                'radius': 800,  # meters
                'risk_level': 'high'
            },
            {
                'name': 'Egmore Railway Station - Construction Zone', 
                'lat': 13.0732, 'lon': 80.2609,
                'radius': 500,
                'risk_level': 'medium'
            },
            {
                'name': 'Marina Beach - Flooding Risk',
                'lat': 13.0499, 'lon': 80.2823,
                'radius': 1200,
                'risk_level': 'medium'
            },
            {
                'name': 'T. Nagar - Traffic Accident Zone',
                'lat': 13.0418, 'lon': 80.2341,
                'radius': 600,
                'risk_level': 'high'
            },
            {
                'name': 'Mylapore Kapaleeshwarar Temple - Crowd Risk',
                'lat': 13.0339, 'lon': 80.2625,
                'radius': 400,
                'risk_level': 'medium'
            },
            {
                'name': 'Anna Nagar - Traffic Congestion Zone',
                'lat': 13.0827, 'lon': 80.2207,
                'radius': 700,
                'risk_level': 'medium'
            },
            {
                'name': 'Velachery - IT Corridor Traffic',
                'lat': 12.9816, 'lon': 80.2207,
                'radius': 600,
                'risk_level': 'medium'
            },
            {
                'name': 'Tambaram - Railway Junction Crowd',
                'lat': 12.9246, 'lon': 80.1204,
                'radius': 500,
                'risk_level': 'high'
            },
            {
                'name': 'Guindy - Industrial Area Risk',
                'lat': 13.0067, 'lon': 80.2206,
                'radius': 400,
                'risk_level': 'medium'
            },
            {
                'name': 'Adyar - River Flooding Zone',
                'lat': 13.0067, 'lon': 80.2206,
                'radius': 800,
                'risk_level': 'high'
            }
        ]
    
    def load_models(self):
        """Load all pre-trained models with Python 3.13 compatibility"""
        try:
            # Load Isolation Forest pipeline
            if os.path.exists('iso_pipeline.pkl'):
                with open('iso_pipeline.pkl', 'rb') as f:
                    self.iso_pipeline = pickle.load(f)
                logger.info("[SUCCESS] Isolation Forest pipeline loaded")
            else:
                logger.warning("[WARN] iso_pipeline.pkl not found")
            
            # Load LSTM Autoencoder
            if os.path.exists('lstm_autoencoder (1).keras'):
                self.lstm_model = tf.keras.models.load_model('lstm_autoencoder (1).keras')
                logger.info("[SUCCESS] LSTM Autoencoder loaded")
            else:
                logger.warning("[WARN] lstm_autoencoder (1).keras not found")
            
            # Load LSTM scaler
            if os.path.exists('lstm_scaler.pkl'):
                with open('lstm_scaler.pkl', 'rb') as f:
                    self.lstm_scaler = pickle.load(f)
                logger.info("[SUCCESS] LSTM scaler loaded")
            else:
                logger.warning("[WARN] lstm_scaler.pkl not found")
            
            # Load LSTM threshold
            if os.path.exists('lstm_threshold.pkl'):
                with open('lstm_threshold.pkl', 'rb') as f:
                    self.lstm_threshold = pickle.load(f)
                logger.info("[SUCCESS] LSTM threshold loaded")
            else:
                logger.warning("[WARN] lstm_threshold.pkl not found")
                
        except Exception as e:
            logger.error(f"[ERROR] Error loading models: {e}")
            # Try alternative loading methods
            try:
                logger.info("[INFO] Trying alternative pickle loading methods...")
                self._try_alternative_loading()
            except Exception as e2:
                logger.error(f"[ERROR] Alternative loading also failed: {e2}")
    
    def _try_alternative_loading(self):
        """Try alternative methods to load pickle files"""
        if os.path.exists('iso_pipeline.pkl') and self.iso_pipeline is None:
            try:
                with open('iso_pipeline.pkl', 'rb') as f:
                    self.iso_pipeline = pickle.load(f)
                logger.info("[SUCCESS] Isolation Forest loaded with alternative method")
            except:
                pass
        
        if os.path.exists('lstm_scaler.pkl') and self.lstm_scaler is None:
            try:
                with open('lstm_scaler.pkl', 'rb') as f:
                    self.lstm_scaler = pickle.load(f)
                logger.info("[SUCCESS] LSTM scaler loaded with alternative method")
            except:
                pass
        
        if os.path.exists('lstm_threshold.pkl') and self.lstm_threshold is None:
            try:
                with open('lstm_threshold.pkl', 'rb') as f:
                    self.lstm_threshold = pickle.load(f)
                logger.info("[SUCCESS] LSTM threshold loaded with alternative method")
            except:
                pass
    
    def haversine_distance(self, lat1, lon1, lat2, lon2):
        """Calculate distance between two points in meters"""
        R = 6371000  # Earth's radius in meters
        phi1 = np.radians(lat1)
        phi2 = np.radians(lat2)
        delta_phi = np.radians(lat2 - lat1)
        delta_lambda = np.radians(lon2 - lon1)
        
        a = np.sin(delta_phi/2)*2 + np.cos(phi1) * np.cos(phi2) * np.sin(delta_lambda/2)*2
        c = 2 * np.arctan2(np.sqrt(a), np.sqrt(1-a))
        
        return R * c
    
    def check_geofencing(self, lat, lon):
        """Check if location is in unsafe zone (Chennai-specific)"""
        alerts = []
        max_risk = 'safe'
        
        for zone in self.chennai_unsafe_zones:
            distance = self.haversine_distance(lat, lon, zone['lat'], zone['lon'])
            if distance <= zone['radius']:
                alerts.append(f"GEOFENCE_VIOLATION_{zone['name'].upper().replace(' ', '_')}")
                if zone['risk_level'] == 'high':
                    max_risk = 'high'
                elif zone['risk_level'] == 'medium' and max_risk != 'high':
                    max_risk = 'medium'
        
        return alerts, max_risk
    
    def check_vitals(self, spo2, heart_rate):
        """Rule-based vital signs checking"""
        alerts = []
        
        if spo2 < 87:
            alerts.append("LOW_SPO2")
        if heart_rate < 90:
            alerts.append("LOW_HEART_RATE")
        elif heart_rate > 100:
            alerts.append("HIGH_HEART_RATE")
            
        return alerts
    
    def isolation_forest_detection(self, sensor_data):
        """Use Isolation Forest for point anomaly detection with custom threshold"""
        try:
            if self.iso_pipeline is None:
                return 0
            
            features_df = pd.DataFrame([[
                sensor_data['accel_x'], sensor_data['accel_y'], sensor_data['accel_z'],
                sensor_data['gyro_x'], sensor_data['gyro_y'], sensor_data['gyro_z'],
                sensor_data['spo2'], sensor_data['heart_rate']
            ]], columns=['accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate'])
            
            # Get anomaly score
            score = self.iso_pipeline.decision_function(features_df)[0]
            
            # Apply threshold
            anomaly = 1 if score < self.iso_threshold else 0
            logger.info(f"[ISO] Score={score:.4f}, Threshold={self.iso_threshold}, Anomaly={anomaly}")
            return anomaly
            
        except Exception as e:
            logger.error(f"Isolation Forest error: {e}")
            return 0
    
    def lstm_sequence_detection(self, person_id, sensor_data):
        """Use LSTM Autoencoder for sequence anomaly detection"""
        try:
            if self.lstm_model is None or self.lstm_scaler is None or self.lstm_threshold is None:
                return 0
            
            if person_id not in self.user_sequences:
                self.user_sequences[person_id] = deque(maxlen=self.sequence_length)
            
            data_point = [
                sensor_data['accel_x'], sensor_data['accel_y'], sensor_data['accel_z'],
                sensor_data['gyro_x'], sensor_data['gyro_y'], sensor_data['gyro_z'],
                sensor_data['spo2'], sensor_data['heart_rate']
            ]
            
            self.user_sequences[person_id].append(data_point)
            
            if len(self.user_sequences[person_id]) < self.sequence_length:
                return 0
            
            sequence = np.array(list(self.user_sequences[person_id]))
            sequence_scaled = self.lstm_scaler.transform(sequence)
            sequence_input = sequence_scaled.reshape(1, self.sequence_length, -1)
            
            reconstruction = self.lstm_model.predict(sequence_input, verbose=0)
            mse = np.mean((sequence_scaled - reconstruction.reshape(sequence_scaled.shape))**2)
            
            return 1 if mse > self.lstm_threshold else 0
            
        except Exception as e:
            logger.error(f"LSTM detection error: {e}")
            return 0
    
    def fusion_logic(self, rule_alerts, ml_iso_anomaly, ml_lstm_anomaly):
        """Apply fusion logic to determine final severity"""
        has_rule_alert = len(rule_alerts) > 0
        has_ml_anomaly = ml_iso_anomaly or ml_lstm_anomaly
        
        detected_by = []
        alert_types = []
        
        if has_rule_alert:
            detected_by.append("Rule")
            alert_types.extend(rule_alerts)
        
        if ml_iso_anomaly:
            detected_by.append("IsolationForest")
            alert_types.append("ML_ISO_ANOMALY")
        
        if ml_lstm_anomaly:
            detected_by.append("LSTM")
            alert_types.append("ML_LSTM_ANOMALY")
        
        if has_rule_alert and has_ml_anomaly:
            severity = 3  # Critical
        elif has_rule_alert:
            severity = 2  # High
        elif has_ml_anomaly:
            severity = 1  # Medium
        else:
            severity = 0  # Normal
        
        return {
            'alert_types': alert_types,
            'detected_by': detected_by,
            'severity': severity
        }
    
    def process_sensor_data(self, data):
        """Main processing function"""
        try:
            person_id = data['person_id']
            lat = data['lat']
            lon = data['lon']
            
            sensor_data = {
                'accel_x': data['accel_x'],
                'accel_y': data['accel_y'], 
                'accel_z': data['accel_z'],
                'gyro_x': data['gyro_x'],
                'gyro_y': data['gyro_y'],
                'gyro_z': data['gyro_z'],
                'spo2': data['spo2'],
                'heart_rate': data['heart_rate']
            }
            
            vital_alerts = self.check_vitals(sensor_data['spo2'], sensor_data['heart_rate'])
            geo_alerts, geo_risk = self.check_geofencing(lat, lon)
            rule_alerts = vital_alerts + geo_alerts
            
            ml_iso_anomaly = self.isolation_forest_detection(sensor_data)
            ml_lstm_anomaly = self.lstm_sequence_detection(person_id, sensor_data)
            
            fusion_result = self.fusion_logic(rule_alerts, ml_iso_anomaly, ml_lstm_anomaly)
            
            response = {
                "person_id": person_id,
                "lat": lat,
                "lon": lon,
                "alert_type": ",".join(fusion_result['alert_types']) if fusion_result['alert_types'] else "NORMAL",
                "detected_by": ",".join(fusion_result['detected_by']) if fusion_result['detected_by'] else "None",
                "severity": fusion_result['severity'],
                "timestamp": datetime.now().isoformat(),
                "geo_risk_level": geo_risk,
                "ml_predictions": {
                    "isolation_forest": ml_iso_anomaly,
                    "lstm_autoencoder": ml_lstm_anomaly
                },
                "vital_status": {
                    "spo2": sensor_data['spo2'],
                    "heart_rate": sensor_data['heart_rate'],
                    "spo2_normal": sensor_data['spo2'] >= 90,
                    "hr_normal": 40 <= sensor_data['heart_rate'] <= 180
                }
            }
            
            return response
            
        except Exception as e:
            logger.error(f"Processing error: {e}")
            return {
                "person_id": data.get('person_id', 'unknown'),
                "error": str(e),
                "severity": 0
            }

# Initialize service
try:
    anomaly_service = AnomalyDetectionService()
    logger.info("[SUCCESS] AnomalyDetectionService initialized successfully")
except Exception as e:
    logger.error(f"[ERROR] Failed to initialize AnomalyDetectionService: {e}")
    class DummyService:
        def __init__(self):
            self.iso_pipeline = None
            self.lstm_model = None
            self.lstm_scaler = None
            self.lstm_threshold = None
            self.chennai_unsafe_zones = []
    anomaly_service = DummyService()
    logger.warning("[WARN] Using dummy service due to initialization failure")

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "models_loaded": {
            "isolation_forest": anomaly_service.iso_pipeline is not None,
            "lstm_autoencoder": anomaly_service.lstm_model is not None,
            "lstm_scaler": anomaly_service.lstm_scaler is not None,
            "lstm_threshold": anomaly_service.lstm_threshold is not None
        },
        "timestamp": datetime.now().isoformat()
    })

@app.route('/detect', methods=['POST'])
def detect_anomaly():
    try:
        data = request.get_json()
        required_fields = ['person_id', 'lat', 'lon', 'accel_x', 'accel_y', 'accel_z', 
                          'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        result = anomaly_service.process_sensor_data(data)
        return jsonify(result)
    except Exception as e:
        logger.error(f"Detection endpoint error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/zones/chennai', methods=['GET'])
def get_chennai_zones():
    return jsonify({
        "zones": anomaly_service.chennai_unsafe_zones,
        "city": "Chennai, India",
        "total_zones": len(anomaly_service.chennai_unsafe_zones)
    })

if __name__ == '__main__':  # ✅ fixed
    logger.info("[AI] Starting AI Anomaly Detection Service...")
    logger.info(f"[MONITOR] Monitoring Chennai area with {len(anomaly_service.chennai_unsafe_zones)} unsafe zones")
    for rule in app.url_map.iter_rules():
        logger.info(f"  {rule.rule} -> {rule.endpoint} [{', '.join(rule.methods)}]")
    logger.info("[AI] Flask app starting on 0.0.0.0:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
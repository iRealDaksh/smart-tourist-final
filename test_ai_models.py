#!/usr/bin/env python3
"""
Test script for AI anomaly detection models
"""

import pickle
import numpy as np
import pandas as pd
import tensorflow as tf
from datetime import datetime
import sys

def test_models():
    """Test loading and using the AI models"""
    print("🧪 Testing AI Models...")
    
    # Test data (sample sensor readings)
    test_data = {
        'person_id': 1,
        'lat': 13.0827,
        'lon': 80.2707,
        'accel_x': 0.2,
        'accel_y': -0.5,
        'accel_z': 10.1,
        'gyro_x': -0.03,
        'gyro_y': -0.07,
        'gyro_z': -0.02,
        'spo2': 97.2,
        'heart_rate': 85.2
    }
    
    try:
        # Test Isolation Forest
        print("\n1. Testing Isolation Forest...")
        if os.path.exists('iso_pipeline.pkl'):
            try:
                with open('iso_pipeline.pkl', 'rb') as f:
                    iso_pipeline = pickle.load(f, encoding='latin1')
                
                features = np.array([[
                    test_data['accel_x'], test_data['accel_y'], test_data['accel_z'],
                    test_data['gyro_x'], test_data['gyro_y'], test_data['gyro_z'],
                    test_data['spo2'], test_data['heart_rate']
                ]])
                
                prediction = iso_pipeline.predict(features)[0]
                print(f"   ✅ Isolation Forest: {'Anomaly' if prediction == -1 else 'Normal'}")
            except Exception as e:
                print(f"   ❌ Error loading iso_pipeline.pkl: {e}")
                # Try different encoding methods
                try:
                    with open('iso_pipeline.pkl', 'rb') as f:
                        iso_pipeline = pickle.load(f, encoding='bytes')
                    print("   ✅ Isolation Forest loaded with bytes encoding")
                except Exception as e2:
                    try:
                        with open('iso_pipeline.pkl', 'rb') as f:
                            iso_pipeline = pickle.load(f)
                        print("   ✅ Isolation Forest loaded with default method")
                    except Exception as e3:
                        print(f"   ❌ All methods failed: {e3}")
                        print("   💡 Suggestion: Regenerate pickle files with current Python version")
        else:
            print("   ❌ iso_pipeline.pkl not found")
        
        # Test LSTM components
        print("\n2. Testing LSTM Components...")
        
        if os.path.exists('lstm_scaler.pkl'):
            try:
                with open('lstm_scaler.pkl', 'rb') as f:
                    lstm_scaler = pickle.load(f, encoding='latin1')
                print("   ✅ LSTM Scaler loaded")
            except Exception as e:
                print(f"   ❌ Error loading lstm_scaler.pkl: {e}")
                try:
                    with open('lstm_scaler.pkl', 'rb') as f:
                        lstm_scaler = pickle.load(f)
                    print("   ✅ LSTM Scaler loaded with fallback method")
                except Exception as e2:
                    print(f"   ❌ Fallback also failed: {e2}")
        else:
            print("   ❌ lstm_scaler.pkl not found")
        
        if os.path.exists('lstm_threshold.pkl'):
            try:
                with open('lstm_threshold.pkl', 'rb') as f:
                    lstm_threshold = pickle.load(f, encoding='latin1')
                print(f"   ✅ LSTM Threshold: {lstm_threshold}")
            except Exception as e:
                print(f"   ❌ Error loading lstm_threshold.pkl: {e}")
                try:
                    with open('lstm_threshold.pkl', 'rb') as f:
                        lstm_threshold = pickle.load(f)
                    print("   ✅ LSTM Threshold loaded with fallback method")
                except Exception as e2:
                    print(f"   ❌ Fallback also failed: {e2}")
        else:
            print("   ❌ lstm_threshold.pkl not found")
        
        if os.path.exists('lstm_autoencoder (1).keras'):
            lstm_model = tf.keras.models.load_model('lstm_autoencoder (1).keras')
            print("   ✅ LSTM Autoencoder loaded")
            
            # Test with dummy sequence (model expects 30 timesteps)
            sequence_length = 30  # Updated to match model expectations
            dummy_sequence = np.random.randn(1, sequence_length, 8)
            reconstruction = lstm_model.predict(dummy_sequence, verbose=0)
            print(f"   ✅ LSTM Model test prediction shape: {reconstruction.shape}")
        else:
            print("   ❌ lstm_autoencoder (1).keras not found")
        
        print("\n🎉 Model testing completed!")
        
    except Exception as e:
        print(f"❌ Error testing models: {e}")

if __name__ == '__main__':
    import os
    test_models()

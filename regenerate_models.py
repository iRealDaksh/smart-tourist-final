#!/usr/bin/env python3
"""
Regenerate ML models for Track and Trail system
Fixes pickle compatibility issues and creates new model files
"""

import pickle
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
import tensorflow as tf
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Input, LSTM, Dense, RepeatVector
from tensorflow.keras.optimizers import Adam
import os
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def generate_synthetic_data(n_samples=1000):
    """Generate synthetic sensor data for training"""
    np.random.seed(42)
    
    # Generate normal sensor data
    data = {
        'accel_x': np.random.normal(0, 0.5, n_samples),
        'accel_y': np.random.normal(0, 0.5, n_samples), 
        'accel_z': np.random.normal(9.8, 0.5, n_samples),  # Gravity + noise
        'gyro_x': np.random.normal(0, 0.1, n_samples),
        'gyro_y': np.random.normal(0, 0.1, n_samples),
        'gyro_z': np.random.normal(0, 0.1, n_samples),
        'spo2': np.random.normal(98, 2, n_samples),
        'heart_rate': np.random.normal(75, 15, n_samples)
    }
    
    # Add some anomalies (5% of data)
    n_anomalies = int(0.05 * n_samples)
    anomaly_indices = np.random.choice(n_samples, n_anomalies, replace=False)
    
    for idx in anomaly_indices:
        # Anomalous patterns
        if np.random.random() < 0.3:  # High acceleration (fall/impact)
            data['accel_x'][idx] = np.random.normal(5, 1)
            data['accel_y'][idx] = np.random.normal(5, 1)
            data['accel_z'][idx] = np.random.normal(15, 2)
        elif np.random.random() < 0.3:  # Low SpO2 (medical emergency)
            data['spo2'][idx] = np.random.normal(70, 5)
            data['heart_rate'][idx] = np.random.normal(120, 20)
        else:  # High gyro (rapid movement)
            data['gyro_x'][idx] = np.random.normal(2, 0.5)
            data['gyro_y'][idx] = np.random.normal(2, 0.5)
            data['gyro_z'][idx] = np.random.normal(2, 0.5)
    
    return pd.DataFrame(data)

def create_lstm_autoencoder(sequence_length=30, n_features=8):
    """Create LSTM autoencoder model"""
    # Input layer
    input_layer = Input(shape=(sequence_length, n_features))
    
    # Encoder
    encoder = LSTM(64, activation='relu', return_sequences=True)(input_layer)
    encoder = LSTM(32, activation='relu', return_sequences=False)(encoder)
    
    # Decoder
    decoder = RepeatVector(sequence_length)(encoder)
    decoder = LSTM(32, activation='relu', return_sequences=True)(decoder)
    decoder = LSTM(64, activation='relu', return_sequences=True)(decoder)
    decoder = Dense(n_features)(decoder)
    
    # Create model
    model = Model(input_layer, decoder)
    model.compile(optimizer=Adam(learning_rate=0.001), loss='mse')
    
    return model

def train_isolation_forest(data):
    """Train Isolation Forest model"""
    logger.info("Training Isolation Forest...")
    
    # Prepare features
    features = data[['accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate']]
    
    # Create pipeline with scaler
    pipeline = Pipeline([
        ('scaler', StandardScaler()),
        ('isolation_forest', IsolationForest(contamination=0.1, random_state=42))
    ])
    
    # Train the model
    pipeline.fit(features)
    
    logger.info("✅ Isolation Forest trained successfully")
    return pipeline

def train_lstm_autoencoder(data, sequence_length=30):
    """Train LSTM autoencoder model"""
    logger.info("Training LSTM Autoencoder...")
    
    # Prepare features
    features = data[['accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate']].values
    
    # Create sequences
    sequences = []
    for i in range(len(features) - sequence_length + 1):
        sequences.append(features[i:i + sequence_length])
    
    sequences = np.array(sequences)
    logger.info(f"Created {len(sequences)} sequences of length {sequence_length}")
    
    # Create and train model
    model = create_lstm_autoencoder(sequence_length, features.shape[1])
    
    # Train the model
    model.fit(sequences, sequences, epochs=50, batch_size=32, validation_split=0.2, verbose=1)
    
    logger.info("✅ LSTM Autoencoder trained successfully")
    return model

def calculate_lstm_threshold(model, data, sequence_length=30):
    """Calculate threshold for LSTM anomaly detection"""
    logger.info("Calculating LSTM threshold...")
    
    # Prepare features
    features = data[['accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate']].values
    
    # Create sequences
    sequences = []
    for i in range(len(features) - sequence_length + 1):
        sequences.append(features[i:i + sequence_length])
    
    sequences = np.array(sequences)
    
    # Get reconstructions
    reconstructions = model.predict(sequences, verbose=0)
    
    # Calculate reconstruction errors
    mse_errors = np.mean((sequences - reconstructions)**2, axis=(1, 2))
    
    # Set threshold as 95th percentile of errors
    threshold = np.percentile(mse_errors, 95)
    
    logger.info(f"✅ LSTM threshold calculated: {threshold}")
    return threshold

def create_lstm_scaler(data):
    """Create scaler for LSTM model"""
    logger.info("Creating LSTM scaler...")
    
    features = data[['accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z', 'spo2', 'heart_rate']]
    scaler = StandardScaler()
    scaler.fit(features)
    
    logger.info("✅ LSTM scaler created successfully")
    return scaler

def save_models(iso_pipeline, lstm_model, lstm_scaler, lstm_threshold):
    """Save all models with proper encoding"""
    logger.info("Saving models...")
    
    try:
        # Save Isolation Forest pipeline
        with open('iso_pipeline.pkl', 'wb') as f:
            pickle.dump(iso_pipeline, f, protocol=pickle.HIGHEST_PROTOCOL)
        logger.info("✅ iso_pipeline.pkl saved")
        
        # Save LSTM model
        lstm_model.save('lstm_autoencoder (1).keras')
        logger.info("✅ lstm_autoencoder (1).keras saved")
        
        # Save LSTM scaler
        with open('lstm_scaler.pkl', 'wb') as f:
            pickle.dump(lstm_scaler, f, protocol=pickle.HIGHEST_PROTOCOL)
        logger.info("✅ lstm_scaler.pkl saved")
        
        # Save LSTM threshold
        with open('lstm_threshold.pkl', 'wb') as f:
            pickle.dump(lstm_threshold, f, protocol=pickle.HIGHEST_PROTOCOL)
        logger.info("✅ lstm_threshold.pkl saved")
        
    except Exception as e:
        logger.error(f"Error saving models: {e}")
        raise

def main():
    """Main function to regenerate all models"""
    logger.info("🔄 Regenerating ML models for Track and Trail system...")
    
    try:
        # Generate synthetic training data
        logger.info("Generating synthetic training data...")
        data = generate_synthetic_data(2000)  # More data for better training
        logger.info(f"Generated {len(data)} samples")
        
        # Train Isolation Forest
        iso_pipeline = train_isolation_forest(data)
        
        # Train LSTM Autoencoder
        lstm_model = train_lstm_autoencoder(data)
        
        # Create LSTM scaler
        lstm_scaler = create_lstm_scaler(data)
        
        # Calculate LSTM threshold
        lstm_threshold = calculate_lstm_threshold(lstm_model, data)
        
        # Save all models
        save_models(iso_pipeline, lstm_model, lstm_scaler, lstm_threshold)
        
        logger.info("🎉 All models regenerated successfully!")
        logger.info("📁 Files created:")
        logger.info("   - iso_pipeline.pkl")
        logger.info("   - lstm_autoencoder (1).keras")
        logger.info("   - lstm_scaler.pkl")
        logger.info("   - lstm_threshold.pkl")
        
        # Test the models
        logger.info("\n🧪 Testing regenerated models...")
        os.system("python test_ai_models.py")
        
    except Exception as e:
        logger.error(f"❌ Error regenerating models: {e}")
        raise

if __name__ == '__main__':
    main()

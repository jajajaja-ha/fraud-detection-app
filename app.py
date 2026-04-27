from flask import Flask, request, jsonify, render_template
import pandas as pd
import joblib
import numpy as np
import os

app = Flask(__name__)

# Load model, scaler and features
model = joblib.load('model/fraud_model.pkl')
scaler = joblib.load('model/scaler.pkl')
features_list = joblib.load('model/features.pkl')

@app.route('/')
def home():
    return render_template('dashboard.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/random')
def random_page():
    return render_template('random.html')

@app.route('/upload')
def upload_page():
    return render_template('upload.html')

@app.route('/history')
def history_page():
    return render_template('history.html')

@app.route('/results')
def results():
    return render_template('results.html')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        if not data or 'features' not in data:
            return jsonify({"error": "No features provided"}), 400

        features = data['features']
        
        # Convert to DataFrame with correct columns
        features_df = pd.DataFrame([features], columns=features_list)
        
        # Scale only Time and Amount (very important)
        features_df[['Time', 'Amount']] = scaler.transform(features_df[['Time', 'Amount']])
        
        # Make prediction
        prediction = model.predict(features_df)[0]
        probability = model.predict_proba(features_df)[0][1]
        
        return jsonify({
            "fraud": int(prediction),
            "probability": float(probability * 100)
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/predict_csv', methods=['POST'])
def predict_csv():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400

        df = pd.read_csv(file)

        # Validate columns
        missing_cols = [col for col in features_list if col not in df.columns]
        if missing_cols:
            return jsonify({"error": f"Missing columns: {', '.join(missing_cols)}"}), 400

        features_df = df[features_list].copy()

        # Scale only Time and Amount
        features_df[['Time', 'Amount']] = scaler.transform(features_df[['Time', 'Amount']])

        predictions = model.predict(features_df)
        probabilities = model.predict_proba(features_df)

        results = []
        for i in range(len(df)):
            results.append({
                "index": int(i),
                "time": float(df.iloc[i]['Time']),
                "amount": float(df.iloc[i]['Amount']),
                "fraud": int(predictions[i]),
                "probability": float(probabilities[i][1] * 100)
            })

        total = len(results)
        fraud_count = int(np.sum(predictions))
        safe_count = total - fraud_count

        response = {
            "total": total,
            "fraud_count": fraud_count,
            "safe_count": safe_count,
            "results": results
        }

        # If actual class labels exist, calculate accuracy
        if 'Class' in df.columns:
            accuracy = float(np.mean(predictions == df['Class'].values) * 100)
            response["accuracy"] = round(accuracy, 2)

        return jsonify(response)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=False)


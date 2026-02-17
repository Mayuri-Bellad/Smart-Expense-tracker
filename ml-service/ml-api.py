from flask import Flask, request, jsonify
import joblib
import numpy as np

app = Flask(__name__)

# Load trained model
model = joblib.load("expense_model.pkl")

@app.route("/predict", methods=["POST"])
def predict():
    data = request.json or {}

    last6 = data.get("last6")
    month = data.get("month")

    # Validate inputs
    if not isinstance(last6, list) or len(last6) != 6:
        return jsonify({"error": "last6 must be an array of 6 numbers"}), 400
    if not isinstance(month, int) or month < 1 or month > 12:
        return jsonify({"error": "month must be an int between 1 and 12"}), 400

    # Model expects 7 features: 6 month totals + month number
    features = np.array(last6 + [month], dtype=float).reshape(1, -1)

    prediction = model.predict(features)[0]

    return jsonify({"prediction": float(max(0, prediction))})

if __name__ == "__main__":
    app.run(port=5001, debug=True)

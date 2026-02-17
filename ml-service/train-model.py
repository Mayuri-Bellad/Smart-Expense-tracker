import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error

# =========================
# Load monthly totals data
# =========================
# CSV format:
# month,total
# 2025-07,12000
# 2025-08,14500
df = pd.read_csv("monthly_totals.csv")
df["month_date"] = pd.to_datetime(df["month"] + "-01")
df["month_num"] = df["month_date"].dt.month
df = df.sort_values("month_date")

totals = df["total"].astype(float).values
month_nums = df["month_num"].astype(int).values

# ==========================================
# Build rolling-window dataset
# X = last 6 months totals + target month num
# y = target month total
# ==========================================
X, y = [], []

for i in range(6, len(totals)):
    last6 = totals[i-6:i].tolist()           # 6 features
    target_month = int(month_nums[i])        # 1 feature
    X.append(last6 + [target_month])         # total 7 features
    y.append(float(totals[i]))

X = np.array(X, dtype=float)
y = np.array(y, dtype=float)

if len(X) < 5:
    raise ValueError(
        "Not enough data. Add more rows to monthly_totals.csv "
        "(need at least 12+ months for better training)."
    )

# =========================
# Train/test split
# =========================
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# =========================
# Train model
# =========================
rf = RandomForestRegressor(n_estimators=300, random_state=42)
rf.fit(X_train, y_train)

# =========================
# Evaluate
# =========================
pred = rf.predict(X_test)

r2 = r2_score(y_test, pred)
mae = mean_absolute_error(y_test, pred)
rmse = np.sqrt(mean_squared_error(y_test, pred))

print("Model trained successfully ✅")
print("R2:", r2)
print("MAE:", mae)
print("RMSE:", rmse)

# =========================
# Save model
# =========================
joblib.dump(rf, "expense_model.pkl")
print("Saved expense_model.pkl (expects 7 features)")

# Flexaura Wearable IMU Machine Learning Pipeline

> **CRITICAL ARCHITECTURAL DISTINCTION:**  
> This pipeline is an independent Python machine-learning system specifically engineered for **wearable inertial sensor (IMU) time-series data** (accelerometer and gyroscope). It is completely separate from Flexaura's browser-based camera video pose-estimation system (MediaPipe/WebAssembly). Do not confuse or combine camera landmark vectors with IMU physical measurements.

---

## 1. Dataset Attribution & Terms of Use

- **Source Dataset:** Physical Therapy Exercises Dataset
- **Authors:** Aras Yurtman & Billur Barshan
- **Institutions:** Department of Computer Science, KU Leuven, Belgium & Department of Electrical and Electronics Engineering, Bilkent University, Ankara, Turkey.
- **Primary Publication:**  
  A. Yurtman and B. Barshan, *"Automated evaluation of physical therapy exercises using multi-template dynamic time warping on wearable sensor signals,"* **Computer Methods and Programs in Biomedicine**, 117(2):189–207, November 2014. [DOI: 10.1016/j.cmpb.2014.07.003](https://doi.org/10.1016/j.cmpb.2014.07.003)
- **Ethics Approval:** The data collection procedure was formally approved by the Bilkent University Ethics Committee for Research Involving Human Participants. All participants provided informed consent and identities remain fully anonymized.
- **Terms & Redistribution:** The dataset is distributed for academic, non-commercial research in wearable biomechanics and activity recognition. Commercial deployment or clinical diagnosis without independent institutional validation is prohibited.

---

## 2. Verified Dataset Structure & File Inventory

Direct inspection (`python ml/inspect_dataset.py`) verified the following physical layout:

| Attribute | Verified Value | Details |
| :--- | :--- | :--- |
| **Subjects** | 5 | `s1`, `s2`, `s3`, `s4`, `s5` |
| **Exercises** | 8 | `e1` through `e8` (Rehabilitation movements) |
| **Sensor Units** | 5 | `u1` (Torso), `u2` (Upper arm), `u3` (Forearm), `u4` (Thigh), `u5` (Shank) |
| **Sampling Frequency** | 25.0 Hz | $\Delta t = 0.04$ seconds per sample |
| **Total Files** | 440 text files | 200 `template_session.txt`, 200 `test.txt`, 40 `template_times.txt` |
| **Total Recorded Timesteps** | 1,378,015 samples | Over 15.3 hours of synchronized wearable multi-sensor data |
| **Missing Values / NaNs** | **0** | Verified across all channels and recordings |
| **Recording Durations** | 854 to 6,067 samples | 34.2 seconds to 242.7 seconds per trial (Mean = 137.8 s) |

### Verified CSV Columns
Each session recording contains semicolons-separated numerical values with identical headers:
```csv
time index;acc_x;acc_y;acc_z;gyr_x;gyr_y;gyr_z;mag_x;mag_y;mag_z
```

### Inferred Physical Units & Distributions
- **`acc_x, acc_y, acc_z`**: Meters per second squared ($\text{m/s}^2$, SI). Earth gravity $\approx 9.81\text{ m/s}^2$ is observable at rest; dynamic excursions range from $-27.8\text{ m/s}^2$ to $+30.5\text{ m/s}^2$ ($\approx \pm 3g$).
- **`gyr_x, gyr_y, gyr_z`**: Radians per second ($\text{rad/s}$, SI). Rest values center at $0.00\text{ rad/s}$ with standard deviation $\approx 0.03\text{ rad/s}$; active limb motions reach $\pm 9.5\text{ rad/s}$ ($\approx 544^\circ/\text{s}$).
- **`mag_x, mag_y, mag_z`**: Normalized magnetic field vectors $[-1.0, 1.0]$.

---

## 3. Explicit Hardware Mapping to InvenSense MPU6050

An InvenSense MPU6050 is a 6-DOF sensor with a 3-axis accelerometer and 3-axis gyroscope. It does **not** contain an internal magnetometer. Therefore, the Flexaura machine-learning pipeline defaults strictly to the 6 primary IMU channels (`acc_x`, `acc_y`, `acc_z`, `gyr_x`, `gyr_y`, `gyr_z`), providing direct hardware compatibility.

### 3.1 Unit Conversion Mathematics

1. **Accelerometer Conversion (Raw 16-bit integer $\to \text{m/s}^2$):**
   $$a_{\text{SI}} = \left( \frac{\text{raw\_accel}}{\text{Sensitivity}_{\text{acc}}} \right) \times 9.80665\,\text{m/s}^2$$
   - $\pm 2g$: $16{,}384\,\text{LSB}/g$
   - $\pm 4g$ *(Recommended for physiotherapy)*: $8{,}192\,\text{LSB}/g$
   - $\pm 8g$: $4{,}096\,\text{LSB}/g$
   - $\pm 16g$: $2{,}048\,\text{LSB}/g$

2. **Gyroscope Conversion (Raw 16-bit integer $\to \text{rad/s}$):**
   $$\omega_{\text{SI}} = \left( \frac{\text{raw\_gyro}}{\text{Sensitivity}_{\text{gyro}}} \right) \times \frac{\pi}{180}$$
   - $\pm 250^\circ/\text{s}$: $131.0\,\text{LSB}/(^\circ/\text{s})$
   - $\pm 500^\circ/\text{s}$: $65.5\,\text{LSB}/(^\circ/\text{s})$
   - $\pm 1000^\circ/\text{s}$ *(Recommended for physiotherapy)*: $32.8\,\text{LSB}/(^\circ/\text{s})$
   - $\pm 2000^\circ/\text{s}$: $16.4\,\text{LSB}/(^\circ/\text{s})$

### 3.2 Microcontroller Register Settings (ESP32 / Arduino)
To match the dataset's native 25 Hz sampling rate on an ESP32:
```c
// Configure sample rate divider: Rate = 1000 / (1 + SMPLRT_DIV)
// SMPLRT_DIV = 39 yields exactly 25.0 Hz (40 ms period)
Wire.beginTransmission(0x68);
Wire.write(0x19); // SMPLRT_DIV register
Wire.write(39);   // 1000 / (1 + 39) = 25 Hz
Wire.endTransmission();

// Set Accelerometer to +/- 4g (AFS_SEL = 1)
Wire.beginTransmission(0x68);
Wire.write(0x1C);
Wire.write(0x08);
Wire.endTransmission();

// Set Gyroscope to +/- 1000 deg/s (FS_SEL = 2)
Wire.beginTransmission(0x68);
Wire.write(0x1B);
Wire.write(0x10);
Wire.endTransmission();
```

---

## 4. Zero Data Leakage Preprocessing Architecture

When applying sliding windows with overlap to time-series data, random shuffling of windows causes **catastrophic data leakage**: consecutive windows from the same movement session leak identical biomechanical dynamics between train and test splits, producing artificially inflated metrics that fail completely on unseen patients.

To prevent leakage:
1. **Subject-Level Partitioning:** The dataset is partitioned strictly at the **Subject ID level** *before* any windowing occurs:
   - **Training Set:** Subjects `s1`, `s2`, `s3`, `s4` (80% of subjects).
   - **Held-Out Test Set:** Subject `s5` (20% of subjects - completely unseen individual).
2. **Window Parameters:** Fixed duration of $2.0$ seconds ($50$ samples @ 25 Hz) with 50% overlap ($25$ sample step).
3. **Engineered Feature Set (88 dimensions per window):**
   For each of the 6 IMU channels (`acc_x`, `acc_y`, `acc_z`, `gyr_x`, `gyr_y`, `gyr_z`) plus the 2 Euclidean 3D magnitude vectors ($\|\vec{a}\|_2$, $\|\vec{\omega}\|_2$):
   - **Time-Domain:** Mean, Standard Deviation, Minimum, Maximum, Peak-to-Peak Range, Root Mean Square (RMS), Mean-Crossing Rate (MCR), Signal Energy, Interquartile Range (IQR).
   - **Frequency-Domain:** Spectral Energy via Fast Fourier Transform (FFT) and Dominant Movement Frequency (excluding DC).

---

## 5. Empirical Evaluation Results (Actual Runs)

> All metrics below were computed strictly by executing `ml/evaluate.py` against the **held-out subject `s5`** test set (1,950 continuous 2-second windows = 65.0 minutes of recorded exercise movement).

### 5.1 Primary Baseline: Logistic Regression Classifier
*Model artifact: `ml/models/logistic_regression_exercise.joblib`*

- **Overall Accuracy:** **79.28%**
- **Balanced Accuracy:** **79.31%**
- **Macro Precision:** **78.14%**
- **Macro Recall:** **79.31%**
- **Macro F1-Score:** **78.13%**
- **Weighted F1-Score:** **78.00%**
- **Single Window Inference Latency:** **2.6 ms**

#### Per-Class Performance Breakdown
| Exercise Class | Precision | Recall | F1-Score | Support (Windows) |
| :--- | :---: | :---: | :---: | :---: |
| **`e1`** | 56.37% | 82.21% | 66.88% | 253 |
| **`e2`** | 44.53% | 43.31% | 43.91% | 254 |
| **`e3`** | **94.96%** | **100.00%** | **97.42%** | 245 |
| **`e4`** | **99.57%** | **97.50%** | **98.53%** | 240 |
| **`e5`** | **97.40%** | **95.34%** | **96.36%** | 236 |
| **`e6`** | **100.00%** | **100.00%** | **100.00%** | 248 |
| **`e7`** | 32.28% | 17.37% | 22.59% | 236 |
| **`e8`** | **100.00%** | **98.74%** | **99.37%** | 238 |

#### Confusion Matrix
```
True \ Pred  |     e1 |     e2 |     e3 |     e4 |     e5 |     e6 |     e7 |     e8 | Total
--------------------------------------------------------------------------------------------
e1           |    208 |     40 |      0 |      0 |      0 |      0 |      5 |      0 |   253
e2           |     63 |    110 |      0 |      0 |      0 |      0 |     81 |      0 |   254
e3           |      0 |      0 |    245 |      0 |      0 |      0 |      0 |      0 |   245
e4           |      0 |      0 |      0 |    234 |      6 |      0 |      0 |      0 |   240
e5           |      0 |      0 |     10 |      1 |    225 |      0 |      0 |      0 |   236
e6           |      0 |      0 |      0 |      0 |      0 |    248 |      0 |      0 |   248
e7           |     98 |     97 |      0 |      0 |      0 |      0 |     41 |      0 |   236
e8           |      0 |      0 |      3 |      0 |      0 |      0 |      0 |    235 |   238
--------------------------------------------------------------------------------------------
Total Pred   |    369 |    247 |    258 |    235 |    231 |    248 |    127 |    235 |  1950
```

### 5.2 Pure-NumPy Random Forest Baseline
*Model artifact: `ml/models/random_forest_exercise.joblib`*
*(Implemented with vectorized pure-NumPy tree bagging to guarantee 100% operation on systems with strict Windows Application Control / AppLocker policies that restrict compiled C-extension DLLs)*

- **Overall Accuracy:** **50.77%**
- **Balanced Accuracy:** **51.50%**
- **Macro F1-Score:** **47.07%**
- **Single Window Inference Latency:** **0.20 ms**
- **Clinical Observation:** Non-linear decision trees without feature covariance modeling experience higher inter-subject variance on torso unit `u1` between exercises `e1`, `e2`, and `e7`, while maintaining near-perfect recognition on `e3` (99.8% F1), `e4` (98.3% F1), and `e8` (99.8% F1).

### 5.3 Execution Quality Classification Baseline (Correct vs. Fast vs. Low-Amplitude)
*Model artifact: `ml/models/random_forest_execution_type.joblib`*
*(Trained on template session intervals annotated in `template_times.txt`)*

- **Overall Accuracy:** **46.43%**
- **Balanced Accuracy:** **43.47%**
- **Macro Precision:** **52.02%**
- **Macro F1-Score:** **41.31%**
- **Class Breakdown:** Correct (Precision 45.8%, Recall 71.1%, F1 55.7%), Fast (Precision 35.3%, Recall 40.0%, F1 37.5%), Low-Amplitude (Precision 75.0%, Recall 19.4%, F1 30.8%).

---

## 6. Clinical Boundaries & Ethical Disclaimers

1. **Non-Diagnostic:** This model is an experimental statistical baseline trained on wearable inertial time-series data. It is **NOT** a medical diagnostic tool and must not be used to diagnose neuromuscular injuries, joint pathologies, or musculoskeletal conditions.
2. **Posture & Deviation Scope:** The model does not detect arbitrary, unconstrained incorrect postures. It evaluates specific sensor dynamics according to the recorded protocol.
3. **No Camera Video Analysis:** This pipeline does not analyze camera video, optical RGB frames, or MediaPipe landmarks.
4. **Patient Safety:** Do not connect this model to live patient biofeedback or unsupervised home clinical therapy without clinical trials and institutional review.

---

## 7. Step-by-Step Reproducible Execution Commands

### Setup Environment
```bash
python -m pip install -r ml/requirements.txt
```

### Step 1: Inspect Raw Dataset
```bash
python ml/inspect_dataset.py --data-dir "physical+therapy+exercises+dataset" --output-json ml/dataset_inspection.json
```

### Step 2: Preprocess with Zero Data Leakage
```bash
# 8-Class Exercise Classification (Subject s5 holdout)
python ml/preprocess.py --data-dir "physical+therapy+exercises+dataset" --task exercise --test-subject s5

# 3-Class Execution Quality Classification (Correct, Fast, Low-Amplitude)
python ml/preprocess.py --data-dir "physical+therapy+exercises+dataset" --task execution_type --output-dir ml/data/processed_quality --test-subject s5
```

### Step 3: Train Baseline Models
```bash
# Train Random Forest baseline
python ml/train.py --model random_forest --task exercise

# Train Regularized Logistic Regression baseline
python ml/train.py --model logistic_regression --task exercise

# Train Execution Quality baseline
python ml/train.py --model random_forest --task execution_type
```

### Step 4: Evaluate Models on Held-Out Subject
```bash
# Evaluate Random Forest Exercise Classifier
python ml/evaluate.py --model-file ml/models/random_forest_exercise.joblib

# Evaluate Logistic Regression Exercise Classifier
python ml/evaluate.py --model-file ml/models/logistic_regression_exercise.joblib

# Evaluate Execution Quality Classifier
python ml/evaluate.py --model-file ml/models/random_forest_execution_type.joblib
```

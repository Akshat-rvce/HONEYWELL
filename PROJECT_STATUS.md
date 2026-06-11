# Project Status & Overview Report: Accent Shift

This document provides a comprehensive summary of the current state of the **Accent Shift** project, detailing its architecture, implemented features, and what remains to be completed.

---

## 1. Project Overview
**Accent Shift** is an end-to-end prototype web application designed for **AI-powered Accent Detection and Voice Accent Conversion**. The project is split into three main components:
1. **Frontend (`client/`)**: A React user interface built using Vite, Tailwind CSS, and Framer Motion.
2. **Backend (`server/`)**: An Express.js (Node.js) server that handles audio file uploads and routes request handling.
3. **ML Service (`ml-service/`)**: A Python FastAPI server that performs audio preprocessing, extracts features, runs PyTorch CNN classification, and simulates voice conversion.

---

## 2. Component breakdown

### 📁 1. Frontend Client (`client/vite-project/`)
- **Technology Stack**: React, Vite, Tailwind CSS, Framer Motion, React Router DOM, Axios.
- **Pages Implemented**:
  - `LandingPage.jsx`: Modern, responsive hero page with animations showcasing key features and workflow.
  - `ConvertPage.jsx`: The main dashboard for selecting target accents, uploading files, and initiating inference.
  - `ResultsPage.jsx`: Detailed display of audio analysis, confidence levels, and audio players.
  - `AboutPage.jsx`: Overview of the technical pipeline.
  - `NotFoundPage.jsx`: Custom 404 handler.
- **Components Implemented**:
  - Custom UI elements (`Navbar.jsx`, `Footer.jsx`, `LoadingSpinner.jsx`, `FeatureCard.jsx`, `MetricCard.jsx`, `ResultCard.jsx`).
  - Audio widgets (`AudioUploader.jsx`, `AudioPlayer.jsx`, `AccentSelector.jsx`).
- **Current Integration Status**:
  - ⚠️ **Note**: `App.jsx` currently contains a bare-minimum, single-button uploader page. The fully designed pages and component routing are sitting in `/src/pages` and `/src/components` but are not yet wired into the main `App.jsx` router.
  - `main.jsx` is configured with `BrowserRouter`.

---

### 📁 2. Backend Express Server (`server/`)
- **Technology Stack**: Node.js, Express, Multer, Axios, FormData.
- **Directories**:
  - `storage/uploads/`: Directory where original uploaded files are cached.
  - `storage/outputs/`: Directory where mock converted output files are stored.
- **Endpoints Defined**:
  - `/api/ml/status` (checks Python ML Service health).
  - `/api/predict-accent` (receives audio, forwards it to the ML service, and returns predicted accent details).
  - `/api/convert` (receives audio and target accent details, forwards them to the ML service, and caches the result).
  - `/audio/:filename` (serves static audio files from both the uploads and outputs folders).
  - `/api/upload/audio` (a basic placeholder endpoint used by the initial `App.jsx` uploader).

---

### 📁 3. Machine Learning Service (`ml-service/`)
- **Technology Stack**: FastAPI, PyTorch, Librosa, NumPy, Uvicorn.
- **Feature Extraction & Processing**:
  - `audio_preprocessor.py`: Librosa-based loading, resampling to 16kHz, stereo-to-mono downmixing, and silent portion trimming (`librosa.effects.trim`).
  - `feature_extractor.py`: Extracts Mel Spectrograms and MFCC shapes.
- **Inference & Model Architecture**:
  - `accent_classifier.py`: A PyTorch CNN (Convolutional Neural Network) architecture optimized for Mel spectrogram tensor inputs. Handles 6 primary accent classes: **Hindi, Chinese, Korean, Arabic, Spanish, and Vietnamese**.
  - `accent_predictor.py`: Evaluates loaded models from checkpoints (`checkpoints/prototype.pt`). If no checkpoint is found, it falls back to a deterministic, filename-based mock prediction so the app remains responsive during development.
- **Pipelines**:
  - `training/train_accent_classifier.py`: Training script for the PyTorch CNN.
  - `evaluation/evaluate_accent_classifier.py`: Metrics extraction script.
  - `scripts/`: Scripts to download datasets (`download_l2_arctic.py` for L2-ARCTIC) and verify datasets.

---

## 3. What Has Been Done vs. What Remains

### ✅ Done
- **UI Design**: Created a comprehensive, premium dashboard client styling (Tailwind CSS, custom dark theme layouts) with rich visual cues, waveforms, and navigation layouts.
- **Pipeline Infrastructure**: Integrated Node.js backend acting as a gateway and routing traffic seamlessly to a pythonic ML microservice.
- **Pre-Processing and Feature Extraction**: Fully functional Python audio preprocessing pipeline (resampling, trimming, feature extraction).
- **Classification Engine**: Designed and implemented the complete CNN training, evaluation, and inference code for accent detection.
- **Mock Functionality**: Created mock fallbacks for classification and conversion so that the application can be run, tested, and demoed in a dry-run environment.

### ⏳ Remaining (Next Steps)
1. **Frontend Router Wiring**: Replace the basic `App.jsx` with the rich pages and routing configuration in `/src/pages` to expose the premium design.
2. **Model Training**: Run `download_l2_arctic.py` and `train_accent_classifier.py` to train a real `prototype.pt` model weights file and place it in the `checkpoints/` directory.
3. **Accent Voice Conversion implementation**: Currently, `/convert` simply returns the original audio file with updated metadata (mock conversion). A Voice Conversion framework (e.g., StarGAN-VC, FreeVC, or another voice clone model) needs to be integrated to make the audio transformation real.

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from src.preprocessing.audio_preprocessor import process_audio
from src.features.feature_extractor import extract_features
from src.inference.accent_predictor import predict_accent

import tempfile
import os
import time

app = FastAPI()


@app.get("/")
def home():
    return {
        "message": "ML Service Running"
    }


@app.post("/upload")
async def upload_audio(file: UploadFile = File(...)):

    extension = os.path.splitext(file.filename)[1]

    with tempfile.NamedTemporaryFile(
        delete=False,
        suffix=extension
    ) as temp:

        temp.write(await file.read())
        temp_path = temp.name

    try:

        # Preprocess Audio
        result = process_audio(temp_path)

        # Extract Features
        features = extract_features(
            result["audio"],
            result["sample_rate"]
        )

        return {
            "filename": file.filename,
            "sample_rate": result["sample_rate"],
            "duration_seconds": result["duration"],
            "num_samples": len(result["audio"]),
            "mel_shape": features["mel_shape"],
            "mfcc_shape": features["mfcc_shape"]
        }

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/predict-accent")
async def predict_accent_endpoint(audio: UploadFile = File(...)):

    extension = os.path.splitext(audio.filename)[1]

    with tempfile.NamedTemporaryFile(
        delete=False,
        suffix=extension
    ) as temp:

        temp.write(await audio.read())
        temp_path = temp.name

    try:

        result = process_audio(temp_path)
        _ = extract_features(result["audio"], result["sample_rate"])
        prediction = predict_accent(temp_path)

        return {
            "predicted_accent": prediction["predicted_accent"],
            "confidence": prediction["confidence"],
            "duration_seconds": result["duration"],
            "sample_rate": result["sample_rate"]
        }

    except FileNotFoundError as not_found:
        raise HTTPException(status_code=404, detail=str(not_found))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/convert")
async def convert_audio(audio: UploadFile = File(...), targetAccent: str = Form(...)):

    extension = os.path.splitext(audio.filename)[1]

    with tempfile.NamedTemporaryFile(
        delete=False,
        suffix=extension
    ) as temp:

        temp.write(await audio.read())
        temp_path = temp.name

    try:

        result = process_audio(temp_path)
        _ = extract_features(result["audio"], result["sample_rate"])
        prediction = predict_accent(temp_path)

        return {
            "jobId": f"convert-{int(time.time() * 1000)}",
            "status": "completed",
            "sourceAccent": prediction["predicted_accent"],
            "targetAccent": targetAccent,
        }

    except FileNotFoundError as not_found:
        raise HTTPException(status_code=404, detail=str(not_found))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
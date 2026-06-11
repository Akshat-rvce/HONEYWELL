from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from src.preprocessing.audio_preprocessor import process_audio
from src.features.feature_extractor import extract_features
from src.inference.accent_predictor import predict_accent
from src.inference.voice_converter import convert_voice_accent

import tempfile
import os
import time

app = FastAPI()


def _safe_temp_suffix(filename: str) -> str:
    safe_name = "".join(
        char if char.isalnum() or char in (".", "-", "_") else "_"
        for char in os.path.basename(filename or "audio.wav")
    )
    return f"_{safe_name}"


@app.get("/")
def home():
    return {
        "message": "ML Service Running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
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

    extension = _safe_temp_suffix(audio.filename)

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
            "model_mode": prediction.get("model_mode"),
            "reference_similarity": prediction.get("reference_similarity"),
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
async def convert_audio(
    background_tasks: BackgroundTasks,
    audio: UploadFile = File(...),
    targetAccent: str = Form(...),
    accentStrength: str = Form("1.0"),
    emotionLock: str = Form("true")
):
    extension = _safe_temp_suffix(audio.filename)

    with tempfile.NamedTemporaryFile(
        delete=False,
        suffix=extension
    ) as temp:
        temp.write(await audio.read())
        temp_path = temp.name

    try:
        # Safely parse accentStrength and emotionLock
        try:
            strength = float(accentStrength)
        except ValueError:
            strength = 1.0
        
        lock_emotion = emotionLock.lower() in ("true", "1", "yes")

        # Process and classify the original audio
        result = process_audio(temp_path)
        _ = extract_features(result["audio"], result["sample_rate"])
        prediction = predict_accent(temp_path)
        source_accent = prediction["predicted_accent"]

        # Run actual voice conversion
        converted_path = convert_voice_accent(
            temp_path, 
            targetAccent, 
            accent_strength=strength, 
            emotion_lock=lock_emotion
        )

        # Queue temp file cleanups for after the response has been sent
        background_tasks.add_task(os.remove, temp_path)
        background_tasks.add_task(os.remove, converted_path)

        headers = {
            "X-Source-Accent": source_accent,
            "X-Target-Accent": targetAccent,
            "Access-Control-Expose-Headers": "X-Source-Accent, X-Target-Accent"
        }

        return FileResponse(converted_path, media_type="audio/wav", headers=headers)

    except FileNotFoundError as not_found:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=404, detail=str(not_found))
    except Exception as exc:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=str(exc))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, log_level="info")

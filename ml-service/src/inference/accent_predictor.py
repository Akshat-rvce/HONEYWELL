import os
from typing import Dict

import librosa
import numpy as np
from src.preprocessing.audio_preprocessor import process_audio
from src.features.feature_extractor import extract_features

ACCENT_CLASSES = (
    "American",
    "British",
    "Indian",
    "Australian",
    "French",
    "Spanish",
)

DEFAULT_CHECKPOINT = os.path.join("checkpoints", "prototype.pt")
REFERENCE_AUDIO = (
    ("American", os.path.join("reference_audio", "american-archive-english1.mp3")),
    ("British", os.path.join("reference_audio", "british-archive-english2.mp3")),
    ("Australian", os.path.join("reference_audio", "australian-archive-english3.mp3")),
    ("Australian", os.path.join("reference_audio", "australian-archive-english8.mp3")),
    ("Indian", os.path.join("reference_audio", "indian-archive-hindi1.mp3")),
    ("Indian", os.path.join("reference_audio", "indian-archive-hindi2.mp3")),
    ("French", os.path.join("reference_audio", "french-archive-french1.mp3")),
)

_REFERENCE_CACHE: list[tuple[str, np.ndarray]] | None = None


def _feature_vector(audio_path: str) -> np.ndarray:
    processed = process_audio(audio_path)
    audio = processed["audio"]
    sr = processed["sample_rate"]
    features = extract_features(audio, sr)

    mfcc = features["mfcc"]
    chroma = librosa.feature.chroma_stft(y=audio, sr=sr)
    spectral_centroid = librosa.feature.spectral_centroid(y=audio, sr=sr)
    spectral_bandwidth = librosa.feature.spectral_bandwidth(y=audio, sr=sr)
    spectral_rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)
    zero_crossing = librosa.feature.zero_crossing_rate(audio)
    rms = librosa.feature.rms(y=audio)

    vector = np.concatenate([
        np.mean(mfcc, axis=1),
        np.std(mfcc, axis=1),
        np.mean(chroma, axis=1),
        np.std(chroma, axis=1),
        np.mean(spectral_centroid, axis=1),
        np.std(spectral_centroid, axis=1),
        np.mean(spectral_bandwidth, axis=1),
        np.std(spectral_bandwidth, axis=1),
        np.mean(spectral_rolloff, axis=1),
        np.std(spectral_rolloff, axis=1),
        np.mean(zero_crossing, axis=1),
        np.std(zero_crossing, axis=1),
        np.mean(rms, axis=1),
        np.std(rms, axis=1),
    ]).astype(np.float32)

    vector = np.nan_to_num(vector)
    norm = np.linalg.norm(vector)
    if norm == 0:
        return vector
    return vector / norm


def _load_reference_vectors() -> list[tuple[str, np.ndarray]]:
    global _REFERENCE_CACHE
    if _REFERENCE_CACHE is not None:
        return _REFERENCE_CACHE

    references = []
    for label, path in REFERENCE_AUDIO:
        if os.path.exists(path):
            references.append((label, _feature_vector(path)))

    _REFERENCE_CACHE = references
    return references


def _mock_prediction(audio_path: str) -> Dict[str, float | str]:
    """Fallback reference classifier based on uploaded audio features."""
    references = _load_reference_vectors()
    if not references:
        return {
            "predicted_accent": "Unknown",
            "confidence": 0.0,
            "model_mode": "reference_audio_missing"
        }

    query = _feature_vector(audio_path)
    scores = sorted(
        ((float(np.dot(query, reference)), label) for label, reference in references),
        reverse=True
    )

    best_score, best_label = scores[0]
    second_score = next((score for score, label in scores[1:] if label != best_label), 0.0)
    margin = max(0.0, best_score - second_score)
    if best_score > 0.999:
        confidence = 0.82
    else:
        confidence = 0.48 + min(0.34, margin * 2.6)

    return {
        "predicted_accent": best_label,
        "confidence": round(min(max(confidence, 0.45), 0.9), 2),
        "model_mode": "reference_audio",
        "reference_similarity": round(best_score, 4)
    }


def _predict_with_checkpoint(audio_path: str, checkpoint_path: str) -> Dict[str, float | str]:
    """Load model checkpoint and run inference on the audio file.

    Returns a dict with `predicted_accent` and `confidence`.
    """
    if not os.path.exists(checkpoint_path):
        raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")

    # Load torch and model dynamically to avoid startup overhead/hangs
    import torch
    from src.models.accent_classifier import AccentClassifier

    # Load and prepare model
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = AccentClassifier(num_classes=len(ACCENT_CLASSES))
    state = torch.load(checkpoint_path, map_location=device)
    # Support both state dict and wrapped checkpoint formats
    if isinstance(state, dict) and "model_state_dict" in state:
        state_dict = state["model_state_dict"]
    else:
        state_dict = state
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()

    # Preprocess audio and extract mel
    processed = process_audio(audio_path)
    features = extract_features(processed["audio"], processed["sample_rate"])
    mel = features["mel"]  # shape: (n_mels, frames)

    # Convert to tensor and add batch/channel dims
    mel_tensor = torch.from_numpy(mel).float().unsqueeze(0).unsqueeze(0).to(device)

    with torch.no_grad():
        logits = model(mel_tensor)
        probs = torch.softmax(logits, dim=1).cpu().numpy()[0]

    idx = int(probs.argmax())
    label = ACCENT_CLASSES[idx] if idx < len(ACCENT_CLASSES) else "unknown"
    confidence = float(probs[idx])

    return {"predicted_accent": label, "confidence": round(confidence, 2)}


def predict_accent(audio_path: str) -> Dict[str, float | str]:
    """Predict the accent for a single audio file path.

    If a checkpoint exists at `DEFAULT_CHECKPOINT` and USE_MOCK_MODEL is not "1"
    it will be used. Otherwise this function falls back to a deterministic mock
    prediction to keep the API responsive during development.
    """
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    if os.environ.get("USE_MOCK_MODEL", "1") == "1":
        return _mock_prediction(audio_path)

    # Use a trained checkpoint if available
    checkpoint = os.environ.get("MODEL_CHECKPOINT", DEFAULT_CHECKPOINT)
    if os.path.exists(checkpoint):
        try:
            return _predict_with_checkpoint(audio_path, checkpoint)
        except Exception:
            # Fall back to mock if something goes wrong with the real model
            return _mock_prediction(audio_path)

    # Default fallback
    return _mock_prediction(audio_path)


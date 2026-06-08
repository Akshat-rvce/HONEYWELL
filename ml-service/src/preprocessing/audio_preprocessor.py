import librosa
import numpy as np

TARGET_SR = 16000

def process_audio(audio_path):

    # Load audio
    audio, sr = librosa.load(
        audio_path,
        sr=None
    )

    # Convert stereo to mono
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)

    # Resample to 16kHz
    if sr != TARGET_SR:
        audio = librosa.resample(
            y=audio,
            orig_sr=sr,
            target_sr=TARGET_SR
        )
        sr = TARGET_SR

    # Trim silence
    audio, _ = librosa.effects.trim(
        audio,
        top_db=20
    )

    duration = librosa.get_duration(
        y=audio,
        sr=sr
    )

    return {
        "audio": audio,
        "sample_rate": sr,
        "duration": round(duration, 2)
    }
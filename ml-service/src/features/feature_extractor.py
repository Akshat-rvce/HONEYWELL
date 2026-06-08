import librosa
import numpy as np


def extract_features(audio: np.ndarray, sr: int) -> dict[str, np.ndarray | tuple[int, ...]]:
    """Extract Mel Spectrogram and MFCC features."""

    mel = librosa.feature.melspectrogram(
        y=audio,
        sr=sr,
        n_mels=80
    )

    mfcc = librosa.feature.mfcc(
        y=audio,
        sr=sr,
        n_mfcc=13
    )

    return {
        "mel": mel,
        "mfcc": mfcc,
        "mel_shape": mel.shape,
        "mfcc_shape": mfcc.shape
    }

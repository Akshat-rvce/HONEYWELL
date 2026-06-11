import librosa
import numpy as np
import soundfile as sf
import os
from scipy.signal import lfilter

def _get_envelope(signal: np.ndarray, window_size: int = 1024) -> np.ndarray:
    """Compute smoothed absolute amplitude envelope using a moving average."""
    if len(signal) == 0:
        return np.array([])
    env = np.convolve(np.abs(signal), np.ones(window_size) / window_size, mode="same")
    return env


def convert_voice_accent(
    input_path: str,
    target_accent: str,
    accent_strength: float = 1.0,
    emotion_lock: bool = True,
) -> str:
    """
    Perform acoustic-domain accent conversion on the audio file at input_path.
    Saves the result to a temporary WAV file and returns the path.
    """
    # Clamp accent strength between 0.0 and 1.0
    accent_strength = max(0.0, min(1.0, accent_strength))

    # 1. Load audio at 16kHz
    y, sr = librosa.load(input_path, sr=16000)
    
    # 2. Normalize loudness
    y = librosa.util.normalize(y)
    y_orig_normalized = y.copy()

    # Capture original envelope if Emotion Lock is active
    if emotion_lock:
        env_orig = _get_envelope(y_orig_normalized)
    
    # 3. Apply accent-specific DSP transformations scaled by accent_strength
    accent = target_accent.strip().lower()
    
    if accent_strength > 0.0:
        if accent == "british":
            # British: slightly slower tempo, shift F0 up, boost high frequencies
            rate = 1.0 - (1.0 - 0.93) * accent_strength
            n_steps = 1.0 * accent_strength
            y = librosa.effects.time_stretch(y, rate=rate)
            y = librosa.effects.pitch_shift(y, sr=sr, n_steps=n_steps)
            # Brighter spectral tilt
            y = lfilter([1, -0.15 * accent_strength], [1], y)
            
        elif accent == "american":
            # American: drawl, shift pitch down, warmer mids
            rate = 1.0 + (1.05 - 1.0) * accent_strength
            n_steps = -0.8 * accent_strength
            y = librosa.effects.time_stretch(y, rate=rate)
            y = librosa.effects.pitch_shift(y, sr=sr, n_steps=n_steps)
            # Low-pass spectral warming filter
            y = lfilter([1], [1, -0.1 * accent_strength], y)
            
        elif accent == "australian":
            # Australian: rising terminal pitch inflection, vowel stretching
            rate = 1.0 - (1.0 - 0.95) * accent_strength
            y = librosa.effects.time_stretch(y, rate=rate)
            
            # Apply rising pitch shift towards the end of the file (trailing rising inflection)
            n_samples = len(y)
            part_len = n_samples // 3
            y_part1 = y[:part_len * 2]
            y_part2 = y[part_len * 2:]
            y_part2 = librosa.effects.pitch_shift(y_part2, sr=sr, n_steps=1.8 * accent_strength)
            y = np.concatenate([y_part1, y_part2])
            # Bright high boost
            y = lfilter([1, -0.2 * accent_strength], [1], y)
            
        elif accent == "indian":
            # Indian: native pitch center, crisp consonants (mild high boost + pitch shift)
            rate = 1.0 + (1.02 - 1.0) * accent_strength
            n_steps = 1.2 * accent_strength
            y = librosa.effects.time_stretch(y, rate=rate)
            y = librosa.effects.pitch_shift(y, sr=sr, n_steps=n_steps)
            y = lfilter([1, -0.05 * accent_strength], [1], y)
            
        else:
            # Default fallback (e.g. if target matches source or is unsupported)
            pass

    # 4. If Emotion Lock is active, perform amplitude envelope matching
    if emotion_lock and len(y) > 0 and len(y_orig_normalized) > 0:
        env_transformed = _get_envelope(y)
        # Interpolate original envelope to match the length of the time-stretched output
        env_orig_stretched = np.interp(
            np.linspace(0, 1, len(y)),
            np.linspace(0, 1, len(y_orig_normalized)),
            env_orig
        )
        # Calculate dynamic scaling factor to map original intensity variations back
        scale = np.clip(env_orig_stretched / (env_transformed + 1e-6), 0.1, 10.0)
        y = y * scale
        
    # Normalize final output to prevent clipping
    y = librosa.util.normalize(y)
    
    # 5. Save to temporary file in the same directory
    temp_dir = os.path.dirname(input_path)
    output_filename = f"converted_dsp_{target_accent.lower()}_{os.path.basename(input_path)}"
    output_path = os.path.join(temp_dir, output_filename)
    
    sf.write(output_path, y, sr)
    return output_path


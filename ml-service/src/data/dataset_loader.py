"""PyTorch dataset for loading L2-ARCTIC audio features."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import torch
from torch.utils.data import Dataset

from src.data.metadata_parser import AudioMetadata, build_l2_arctic_metadata, summarize_metadata
from src.features.feature_extractor import extract_features
from src.preprocessing.audio_preprocessor import process_audio


class L2ArcticDataset(Dataset):
    """Dataset that preprocesses L2-ARCTIC WAV files and returns speech features."""

    def __init__(
        self,
        root_dir: str | Path,
        metadata_path: str | Path | None = None,
        return_tensors: bool = True,
    ) -> None:
        """
        Initialize the dataset.

        Args:
            root_dir: Path to the L2-ARCTIC dataset root.
            metadata_path: Optional path to a speaker metadata file.
            return_tensors: Convert feature arrays to PyTorch tensors when True.
        """

        self.root_dir = Path(root_dir).expanduser().resolve()
        self.return_tensors = return_tensors
        self.records: list[AudioMetadata] = build_l2_arctic_metadata(
            dataset_root=self.root_dir,
            metadata_path=metadata_path,
        )

    def __len__(self) -> int:
        """Return the number of audio files in the dataset."""

        return len(self.records)

    def __getitem__(self, index: int) -> dict[str, Any]:
        """Load one audio file and return extracted features with labels."""

        record = self.records[index]
        processed_audio = process_audio(str(record.audio_path))
        features = extract_features(
            processed_audio["audio"],
            processed_audio["sample_rate"],
        )

        mel = features["mel"]
        mfcc = features["mfcc"]

        if self.return_tensors:
            mel = torch.as_tensor(mel, dtype=torch.float32)
            mfcc = torch.as_tensor(mfcc, dtype=torch.float32)

        return {
            "mel": mel,
            "mfcc": mfcc,
            "accent_label": record.accent_label,
            "speaker_id": record.speaker_id,
        }

    def get_statistics(self) -> dict[str, object]:
        """Return speaker, audio file, and accent distribution statistics."""

        return summarize_metadata(self.records)

    @property
    def accent_labels(self) -> list[str]:
        """Return sorted unique accent labels present in the dataset."""

        return sorted({record.accent_label for record in self.records})

    @property
    def speaker_ids(self) -> list[str]:
        """Return sorted unique speaker IDs present in the dataset."""

        return sorted({record.speaker_id for record in self.records})


def to_numpy(feature: torch.Tensor | np.ndarray) -> np.ndarray:
    """Convert a tensor or array feature to a NumPy array."""

    if isinstance(feature, torch.Tensor):
        return feature.detach().cpu().numpy()
    return feature


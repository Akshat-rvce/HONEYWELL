"""CNN accent classifier for Mel spectrogram inputs."""

from __future__ import annotations

import torch
from torch import nn


ACCENT_CLASSES = (
    "Hindi",
    "Chinese",
    "Korean",
    "Arabic",
    "Spanish",
    "Vietnamese",
)


class AccentClassifier(nn.Module):
    """Small CNN that predicts accent logits from Mel spectrograms."""

    def __init__(self, num_classes: int = len(ACCENT_CLASSES)) -> None:
        """
        Initialize the accent classifier.

        Args:
            num_classes: Number of accent classes to predict.
        """

        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(in_channels=1, out_channels=16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(kernel_size=2),
            nn.Conv2d(in_channels=16, out_channels=32, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.AdaptiveAvgPool2d(output_size=(1, 1)),
        )
        self.classifier = nn.Linear(in_features=32, out_features=num_classes)

    def forward(self, mel: torch.Tensor) -> torch.Tensor:
        """
        Predict accent class logits from Mel spectrograms.

        Args:
            mel: Tensor shaped ``[batch, 1, n_mels, frames]`` or
                ``[batch, n_mels, frames]``.

        Returns:
            Tensor shaped ``[batch, num_classes]`` containing class logits.
        """

        if mel.ndim == 3:
            mel = mel.unsqueeze(1)

        features = self.features(mel)
        flattened = torch.flatten(features, start_dim=1)
        return self.classifier(flattened)


def normalize_accent_label(label: str) -> str:
    """Normalize an accent label to the classifier class naming convention."""

    normalized = label.strip().lower()
    for class_name in ACCENT_CLASSES:
        if normalized == class_name.lower():
            return class_name
    return label.strip()


def get_label_to_index() -> dict[str, int]:
    """Return the accent class to integer index mapping."""

    return {class_name: index for index, class_name in enumerate(ACCENT_CLASSES)}


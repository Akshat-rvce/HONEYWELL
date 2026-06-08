"""Train the CNN accent classifier on L2-ARCTIC Mel spectrograms."""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path
from typing import Any

import torch
import torch.nn.functional as F
from torch import nn
from torch.utils.data import DataLoader, Dataset, Subset, random_split


ML_SERVICE_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_SERVICE_ROOT))

from src.data.dataset_loader import L2ArcticDataset  # noqa: E402
from src.data.metadata_parser import discover_wav_files  # noqa: E402
from src.models.accent_classifier import (  # noqa: E402
    ACCENT_CLASSES,
    AccentClassifier,
    get_label_to_index,
    normalize_accent_label,
)


LOGGER = logging.getLogger(__name__)
DEFAULT_CHECKPOINT_PATH = ML_SERVICE_ROOT / "checkpoints" / "accent_classifier.pt"
AUTO_DISCOVERY_PATHS = (
    Path.home() / "accent-shift" / "datasets" / "L2-ARCTIC",
    Path.home() / "datasets" / "L2-ARCTIC",
    Path.cwd() / "datasets" / "L2-ARCTIC",
)
KAGGLEHUB_DATASET_CACHE = (
    Path.home() / ".cache" / "kagglehub" / "datasets" / "divyamagg" / "l2-arctic-data" / "versions"
)


class SupportedAccentDataset(Dataset):
    """Dataset wrapper that keeps only samples from supported accent classes."""

    def __init__(self, dataset: L2ArcticDataset) -> None:
        """
        Initialize the filtered dataset.

        Args:
            dataset: Base L2-ARCTIC dataset.
        """

        self.dataset = dataset
        self.label_to_index = get_label_to_index()
        self.indices = [
            index
            for index, record in enumerate(dataset.records)
            if normalize_accent_label(record.accent_label) in self.label_to_index
        ]

    def __len__(self) -> int:
        """Return the number of supported samples."""

        return len(self.indices)

    def __getitem__(self, index: int) -> dict[str, Any]:
        """Return one supported sample with an integer accent target."""

        sample = self.dataset[self.indices[index]]
        accent_label = normalize_accent_label(sample["accent_label"])
        sample["accent_target"] = self.label_to_index[accent_label]
        sample["accent_label"] = accent_label
        return sample


def collate_mel_batch(samples: list[dict[str, Any]]) -> tuple[torch.Tensor, torch.Tensor]:
    """
    Pad variable-length Mel spectrograms and build a training batch.

    Args:
        samples: Dataset samples containing ``mel`` and ``accent_target``.

    Returns:
        A tuple of Mel tensors shaped ``[batch, 1, 80, max_frames]`` and target
        labels shaped ``[batch]``.
    """

    max_frames = max(sample["mel"].shape[-1] for sample in samples)
    padded_mels = []
    targets = []

    for sample in samples:
        mel = sample["mel"].float()
        if mel.ndim != 2:
            raise ValueError(f"Expected Mel tensor with shape [n_mels, frames], got {mel.shape}")

        frame_padding = max_frames - mel.shape[-1]
        padded_mel = F.pad(mel, pad=(0, frame_padding))
        padded_mels.append(torch.log1p(padded_mel).unsqueeze(0))
        targets.append(int(sample["accent_target"]))

    return torch.stack(padded_mels), torch.tensor(targets, dtype=torch.long)


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""

    parser = argparse.ArgumentParser(description="Train the Accent Shift CNN classifier.")
    parser.add_argument(
        "--data-root",
        default=os.getenv("L2_ARCTIC_ROOT"),
        help=(
            "Path to the L2-ARCTIC dataset root. Defaults to L2_ARCTIC_ROOT, "
            "then auto-discovery."
        ),
    )
    parser.add_argument(
        "--metadata-path",
        default=None,
        help="Optional path to speaker metadata with accent labels.",
    )
    parser.add_argument("--batch-size", type=int, default=16, help="Training batch size.")
    parser.add_argument("--epochs", type=int, default=10, help="Number of training epochs.")
    parser.add_argument("--learning-rate", type=float, default=1e-3, help="Adam learning rate.")
    parser.add_argument("--val-ratio", type=float, default=0.2, help="Validation split ratio.")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for splitting.")
    parser.add_argument("--num-workers", type=int, default=0, help="DataLoader worker count.")
    parser.add_argument(
        "--inspect-dataset",
        action="store_true",
        help="Print dataset statistics and exit without training.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Run one DataLoader batch through the model and exit without training.",
    )
    parser.add_argument(
        "--checkpoint-path",
        default=str(DEFAULT_CHECKPOINT_PATH),
        help="Path where the best model checkpoint is saved.",
    )
    return parser.parse_args()


def resolve_data_root(data_root: str | None) -> Path:
    """
    Resolve and validate the L2-ARCTIC dataset root.

    Args:
        data_root: Optional user-provided dataset path.

    Returns:
        Existing absolute dataset path.

    Raises:
        SystemExit: If no valid dataset path can be found.
    """

    if data_root:
        resolved_path = Path(data_root).expanduser().resolve()
        LOGGER.info("Dataset root: %s", resolved_path)
        if not resolved_path.exists():
            LOGGER.error("Dataset root does not exist: %s", resolved_path)
            LOGGER.error("Pass the real path with --data-root /actual/path/to/L2-ARCTIC")
            raise SystemExit(1)
        return resolved_path

    LOGGER.info("No --data-root provided. Trying automatic dataset discovery.")
    for candidate in (*AUTO_DISCOVERY_PATHS, *discover_kagglehub_dataset_paths()):
        resolved_candidate = candidate.expanduser().resolve()
        LOGGER.info("Checking: %s", resolved_candidate)
        if resolved_candidate.exists():
            LOGGER.info("Auto-discovered dataset root: %s", resolved_candidate)
            return resolved_candidate

    LOGGER.error("Could not find the L2-ARCTIC dataset automatically.")
    LOGGER.error("Searched these locations:")
    for candidate in (*AUTO_DISCOVERY_PATHS, *discover_kagglehub_dataset_paths()):
        LOGGER.error("  %s", candidate.expanduser().resolve())
    LOGGER.error("Pass the real path with --data-root /actual/path/to/L2-ARCTIC")
    raise SystemExit(1)


def discover_kagglehub_dataset_paths() -> list[Path]:
    """Return existing KaggleHub cache versions for the L2-ARCTIC dataset."""

    if not KAGGLEHUB_DATASET_CACHE.exists():
        return []

    return sorted(
        (path for path in KAGGLEHUB_DATASET_CACHE.iterdir() if path.is_dir()),
        reverse=True,
    )


def count_speaker_folders(data_root: Path) -> int:
    """Count likely L2-ARCTIC speaker folders under the dataset root."""

    speaker_folders = {
        wav_path.parent.parent if wav_path.parent.name.lower() == "wav" else wav_path.parent
        for wav_path in discover_wav_files(data_root)
    }
    return len(speaker_folders)


def load_dataset(data_root: Path, metadata_path: str | None) -> L2ArcticDataset:
    """Load the L2-ARCTIC dataset with clear diagnostics."""

    LOGGER.info("Resolved dataset root: %s", data_root)
    LOGGER.info("Speaker folders found: %s", count_speaker_folders(data_root))

    try:
        return L2ArcticDataset(
            root_dir=data_root,
            metadata_path=metadata_path,
            return_tensors=True,
        )
    except FileNotFoundError as error:
        LOGGER.error("%s", error)
        LOGGER.error("Pass the real path with --data-root /actual/path/to/L2-ARCTIC")
        raise SystemExit(1) from error


def log_dataset_summary(dataset: L2ArcticDataset) -> dict[str, object]:
    """Log and return dataset statistics before training."""

    stats = dataset.get_statistics()
    accent_distribution = stats["accent_distribution"]
    detected_accents = ", ".join(accent_distribution.keys()) if accent_distribution else "none"

    LOGGER.info("Dataset root: %s", dataset.root_dir)
    LOGGER.info("Total files: %s", stats["num_audio_files"])
    LOGGER.info("Total speakers: %s", stats["num_speakers"])
    LOGGER.info("Detected accents: %s", detected_accents)

    return stats


def print_dataset_inspection(dataset: L2ArcticDataset) -> None:
    """Print dataset statistics for inspection mode."""

    stats = dataset.get_statistics()
    print("L2-ARCTIC Dataset Inspection")
    print(f"Dataset root: {dataset.root_dir}")
    print(f"Total audio files: {stats['num_audio_files']}")
    print(f"Total speakers: {stats['num_speakers']}")
    print("Accent distribution:")
    for accent_label, count in stats["accent_distribution"].items():
        print(f"  {accent_label}: {count}")


def run_dry_run(
    dataset: SupportedAccentDataset,
    batch_size: int,
    num_workers: int,
    device: torch.device,
) -> None:
    """Run one forward pass to verify DataLoader and model tensor shapes."""

    if len(dataset) == 0:
        LOGGER.error("No samples match supported accent classes: %s", ", ".join(ACCENT_CLASSES))
        raise SystemExit(1)

    dataloader = DataLoader(
        dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        collate_fn=collate_mel_batch,
    )
    mel, labels = next(iter(dataloader))
    model = AccentClassifier(num_classes=len(ACCENT_CLASSES)).to(device)

    with torch.no_grad():
        logits = model(mel.to(device))

    print("Dry run successful.")
    print(f"Batch mel shape: {tuple(mel.shape)}")
    print(f"Batch labels shape: {tuple(labels.shape)}")
    print(f"Logits shape: {tuple(logits.shape)}")


def train_one_epoch(
    model: AccentClassifier,
    dataloader: DataLoader,
    criterion: nn.Module,
    optimizer: torch.optim.Optimizer,
    device: torch.device,
) -> float:
    """Train the model for one epoch and return average loss."""

    model.train()
    total_loss = 0.0
    total_samples = 0

    for mel, targets in dataloader:
        mel = mel.to(device)
        targets = targets.to(device)

        optimizer.zero_grad()
        logits = model(mel)
        loss = criterion(logits, targets)
        loss.backward()
        optimizer.step()

        batch_size = targets.size(0)
        total_loss += loss.item() * batch_size
        total_samples += batch_size

    return total_loss / max(total_samples, 1)


def validate(
    model: AccentClassifier,
    dataloader: DataLoader,
    criterion: nn.Module,
    device: torch.device,
) -> tuple[float, float]:
    """Evaluate the model and return validation loss and accuracy."""

    model.eval()
    total_loss = 0.0
    total_correct = 0
    total_samples = 0

    with torch.no_grad():
        for mel, targets in dataloader:
            mel = mel.to(device)
            targets = targets.to(device)

            logits = model(mel)
            loss = criterion(logits, targets)
            predictions = torch.argmax(logits, dim=1)

            batch_size = targets.size(0)
            total_loss += loss.item() * batch_size
            total_correct += (predictions == targets).sum().item()
            total_samples += batch_size

    average_loss = total_loss / max(total_samples, 1)
    accuracy = total_correct / max(total_samples, 1)
    return average_loss, accuracy


def create_splits(
    dataset: SupportedAccentDataset,
    val_ratio: float,
    seed: int,
) -> tuple[Subset, Subset]:
    """Create deterministic train and validation subsets."""

    if len(dataset) < 2:
        raise ValueError("Need at least two supported samples for train/validation split.")

    val_size = max(1, int(len(dataset) * val_ratio))
    train_size = len(dataset) - val_size
    if train_size == 0:
        train_size = 1
        val_size = len(dataset) - train_size

    generator = torch.Generator().manual_seed(seed)
    train_subset, val_subset = random_split(dataset, [train_size, val_size], generator=generator)
    return train_subset, val_subset


def save_checkpoint(
    checkpoint_path: Path,
    model: AccentClassifier,
    optimizer: torch.optim.Optimizer,
    epoch: int,
    val_loss: float,
    val_accuracy: float,
    train_indices: list[int],
    val_indices: list[int],
) -> None:
    """Save the current best model checkpoint."""

    checkpoint_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "model_state_dict": model.state_dict(),
            "optimizer_state_dict": optimizer.state_dict(),
            "epoch": epoch,
            "val_loss": val_loss,
            "val_accuracy": val_accuracy,
            "class_names": list(ACCENT_CLASSES),
            "train_indices": train_indices,
            "val_indices": val_indices,
        },
        checkpoint_path,
    )


def main() -> None:
    """Train the accent classifier and save the best checkpoint."""

    logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
    args = parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    LOGGER.info("Using device: %s", device)

    data_root = resolve_data_root(args.data_root)
    base_dataset = load_dataset(data_root, args.metadata_path)
    log_dataset_summary(base_dataset)

    if args.inspect_dataset:
        print_dataset_inspection(base_dataset)
        return

    dataset = SupportedAccentDataset(base_dataset)
    skipped_count = len(base_dataset) - len(dataset)
    LOGGER.info("Supported samples: %s", len(dataset))
    LOGGER.info("Skipped unsupported samples: %s", skipped_count)
    LOGGER.info("Accent classes: %s", ", ".join(ACCENT_CLASSES))

    if args.dry_run:
        run_dry_run(dataset, args.batch_size, args.num_workers, device)
        return

    train_subset, val_subset = create_splits(dataset, args.val_ratio, args.seed)
    train_loader = DataLoader(
        train_subset,
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=args.num_workers,
        collate_fn=collate_mel_batch,
    )
    val_loader = DataLoader(
        val_subset,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=args.num_workers,
        collate_fn=collate_mel_batch,
    )

    model = AccentClassifier(num_classes=len(ACCENT_CLASSES)).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=args.learning_rate)

    best_val_loss = float("inf")
    checkpoint_path = Path(args.checkpoint_path).expanduser().resolve()

    for epoch in range(1, args.epochs + 1):
        train_loss = train_one_epoch(model, train_loader, criterion, optimizer, device)
        val_loss, val_accuracy = validate(model, val_loader, criterion, device)

        LOGGER.info(
            "Epoch %s/%s - training loss: %.4f - validation loss: %.4f - validation accuracy: %.2f%%",
            epoch,
            args.epochs,
            train_loss,
            val_loss,
            val_accuracy * 100,
        )

        if val_loss < best_val_loss:
            best_val_loss = val_loss
            save_checkpoint(
                checkpoint_path=checkpoint_path,
                model=model,
                optimizer=optimizer,
                epoch=epoch,
                val_loss=val_loss,
                val_accuracy=val_accuracy,
                train_indices=list(train_subset.indices),
                val_indices=list(val_subset.indices),
            )
            LOGGER.info("Saved best checkpoint: %s", checkpoint_path)


if __name__ == "__main__":
    main()

"""Evaluate a trained Accent Shift CNN classifier."""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

import torch
from torch.utils.data import DataLoader, Subset


ML_SERVICE_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_SERVICE_ROOT))

from src.data.dataset_loader import L2ArcticDataset  # noqa: E402
from src.models.accent_classifier import ACCENT_CLASSES, AccentClassifier  # noqa: E402
from src.training.train_accent_classifier import (  # noqa: E402
    DEFAULT_CHECKPOINT_PATH,
    SupportedAccentDataset,
    collate_mel_batch,
    create_splits,
)


LOGGER = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""

    parser = argparse.ArgumentParser(description="Evaluate the Accent Shift CNN classifier.")
    parser.add_argument(
        "--data-root",
        default=os.getenv("L2_ARCTIC_ROOT"),
        help="Path to the L2-ARCTIC dataset root. Defaults to L2_ARCTIC_ROOT.",
    )
    parser.add_argument(
        "--metadata-path",
        default=None,
        help="Optional path to speaker metadata with accent labels.",
    )
    parser.add_argument("--batch-size", type=int, default=16, help="Evaluation batch size.")
    parser.add_argument("--val-ratio", type=float, default=0.2, help="Fallback validation ratio.")
    parser.add_argument("--seed", type=int, default=42, help="Fallback split seed.")
    parser.add_argument("--num-workers", type=int, default=0, help="DataLoader worker count.")
    parser.add_argument(
        "--checkpoint-path",
        default=str(DEFAULT_CHECKPOINT_PATH),
        help="Path to the trained model checkpoint.",
    )
    return parser.parse_args()


def build_confusion_matrix(
    predictions: list[int],
    targets: list[int],
    num_classes: int,
) -> torch.Tensor:
    """Build a confusion matrix where rows are true labels and columns are predictions."""

    matrix = torch.zeros((num_classes, num_classes), dtype=torch.long)
    for target, prediction in zip(targets, predictions):
        matrix[target, prediction] += 1
    return matrix


def evaluate(
    model: AccentClassifier,
    dataloader: DataLoader,
    device: torch.device,
) -> tuple[float, torch.Tensor, list[float]]:
    """Run evaluation and return accuracy, confusion matrix, and per-class accuracy."""

    model.eval()
    all_predictions: list[int] = []
    all_targets: list[int] = []

    with torch.no_grad():
        for mel, targets in dataloader:
            mel = mel.to(device)
            logits = model(mel)
            predictions = torch.argmax(logits, dim=1).cpu().tolist()

            all_predictions.extend(predictions)
            all_targets.extend(targets.tolist())

    confusion_matrix = build_confusion_matrix(
        predictions=all_predictions,
        targets=all_targets,
        num_classes=len(ACCENT_CLASSES),
    )
    total_correct = int(confusion_matrix.diag().sum().item())
    total_samples = int(confusion_matrix.sum().item())
    accuracy = total_correct / max(total_samples, 1)

    per_class_accuracy = []
    for class_index in range(len(ACCENT_CLASSES)):
        class_total = int(confusion_matrix[class_index].sum().item())
        class_correct = int(confusion_matrix[class_index, class_index].item())
        per_class_accuracy.append(class_correct / class_total if class_total else 0.0)

    return accuracy, confusion_matrix, per_class_accuracy


def print_confusion_matrix(confusion_matrix: torch.Tensor) -> None:
    """Print a readable confusion matrix."""

    header = "True\\Pred".ljust(14) + "".join(label[:8].ljust(10) for label in ACCENT_CLASSES)
    print(header)
    for class_name, row in zip(ACCENT_CLASSES, confusion_matrix.tolist()):
        values = "".join(str(value).ljust(10) for value in row)
        print(class_name.ljust(14) + values)


def main() -> None:
    """Load a checkpoint and evaluate it on the validation split."""

    logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
    args = parse_args()

    if not args.data_root:
        raise ValueError("Provide --data-root or set the L2_ARCTIC_ROOT environment variable.")

    checkpoint_path = Path(args.checkpoint_path).expanduser().resolve()
    if not checkpoint_path.exists():
        raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    LOGGER.info("Using device: %s", device)

    checkpoint = torch.load(checkpoint_path, map_location=device)
    model = AccentClassifier(num_classes=len(ACCENT_CLASSES)).to(device)
    model.load_state_dict(checkpoint["model_state_dict"])

    base_dataset = L2ArcticDataset(
        root_dir=args.data_root,
        metadata_path=args.metadata_path,
        return_tensors=True,
    )
    dataset = SupportedAccentDataset(base_dataset)

    if "val_indices" in checkpoint:
        val_subset = Subset(dataset, checkpoint["val_indices"])
        LOGGER.info("Using validation indices saved in checkpoint.")
    else:
        _, val_subset = create_splits(dataset, args.val_ratio, args.seed)
        LOGGER.info("Using deterministic fallback validation split.")

    dataloader = DataLoader(
        val_subset,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=args.num_workers,
        collate_fn=collate_mel_batch,
    )

    accuracy, confusion_matrix, per_class_accuracy = evaluate(model, dataloader, device)

    print(f"Accuracy: {accuracy * 100:.2f}%")
    print("\nConfusion Matrix:")
    print_confusion_matrix(confusion_matrix)
    print("\nPer-class Accuracy:")
    for class_name, class_accuracy in zip(ACCENT_CLASSES, per_class_accuracy):
        print(f"{class_name}: {class_accuracy * 100:.2f}%")


if __name__ == "__main__":
    main()


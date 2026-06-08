"""Smoke-test the L2-ARCTIC dataset loader and print dataset statistics."""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


ML_SERVICE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ML_SERVICE_ROOT))

from src.data.dataset_loader import L2ArcticDataset  # noqa: E402


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments for the dataset smoke test."""

    parser = argparse.ArgumentParser(description="Test the L2-ARCTIC dataset loader.")
    parser.add_argument(
        "--data-root",
        default=os.getenv("L2_ARCTIC_ROOT"),
        help="Path to the L2-ARCTIC dataset root. Defaults to L2_ARCTIC_ROOT.",
    )
    parser.add_argument(
        "--metadata-path",
        default=None,
        help="Optional path to speaker metadata containing accent labels.",
    )
    parser.add_argument(
        "--skip-sample",
        action="store_true",
        help="Only print metadata statistics without loading audio features.",
    )
    return parser.parse_args()


def main() -> None:
    """Create the dataset, print statistics, and optionally load one sample."""

    args = parse_args()
    if not args.data_root:
        raise ValueError("Provide --data-root or set the L2_ARCTIC_ROOT environment variable.")

    dataset = L2ArcticDataset(
        root_dir=args.data_root,
        metadata_path=args.metadata_path,
        return_tensors=True,
    )

    stats = dataset.get_statistics()
    print("L2-ARCTIC Dataset Statistics")
    print(f"Number of speakers: {stats['num_speakers']}")
    print(f"Number of audio files: {stats['num_audio_files']}")
    print("Accent distribution:")
    for accent_label, count in stats["accent_distribution"].items():
        print(f"  {accent_label}: {count}")

    if args.skip_sample or len(dataset) == 0:
        return

    sample = dataset[0]
    print("\nFirst sample")
    print(f"Speaker ID: {sample['speaker_id']}")
    print(f"Accent label: {sample['accent_label']}")
    print(f"Mel shape: {tuple(sample['mel'].shape)}")
    print(f"MFCC shape: {tuple(sample['mfcc'].shape)}")


if __name__ == "__main__":
    main()

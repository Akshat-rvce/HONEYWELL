"""Check an L2-ARCTIC dataset path and print useful diagnostics."""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path


ML_SERVICE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ML_SERVICE_ROOT))

from src.data.metadata_parser import build_l2_arctic_metadata, summarize_metadata  # noqa: E402


LOGGER = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""

    parser = argparse.ArgumentParser(description="Verify an L2-ARCTIC dataset directory.")
    parser.add_argument(
        "--data-root",
        required=True,
        help="Path to the L2-ARCTIC dataset root.",
    )
    parser.add_argument(
        "--metadata-path",
        default=None,
        help="Optional path to speaker metadata with accent labels.",
    )
    return parser.parse_args()


def main() -> None:
    """Validate dataset existence and print metadata statistics."""

    logging.basicConfig(level=logging.INFO, format="%(levelname)s - %(message)s")
    args = parse_args()

    data_root = Path(args.data_root).expanduser().resolve()
    print(f"Dataset root: {data_root}")

    if not data_root.exists():
        LOGGER.error("Dataset root does not exist: %s", data_root)
        LOGGER.error("Use --data-root /actual/path/to/L2-ARCTIC")
        raise SystemExit(1)

    records = build_l2_arctic_metadata(data_root, args.metadata_path)
    stats = summarize_metadata(records)
    speaker_ids = sorted({record.speaker_id for record in records})

    print(f"Total WAV files: {stats['num_audio_files']}")
    print(f"Total speakers: {stats['num_speakers']}")
    print("Accent distribution:")
    for accent_label, count in stats["accent_distribution"].items():
        print(f"  {accent_label}: {count}")

    print("First 5 speaker IDs:")
    for speaker_id in speaker_ids[:5]:
        print(f"  {speaker_id}")

    print("\nDataset verified successfully.")
    print("\nTrain using:\n")
    print("python src/training/train_accent_classifier.py \\")
    print(f"  --data-root {data_root} \\")
    print("  --batch-size 16 \\")
    print("  --epochs 10")


if __name__ == "__main__":
    main()

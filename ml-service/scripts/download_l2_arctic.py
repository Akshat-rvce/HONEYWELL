"""Download the L2-ARCTIC Kaggle dataset with KaggleHub."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path


DATASET_ID = "divyamagg/l2-arctic-data"


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""

    parser = argparse.ArgumentParser(description="Download L2-ARCTIC from KaggleHub.")
    parser.add_argument(
        "--dataset-id",
        default=DATASET_ID,
        help="Kaggle dataset identifier to download.",
    )
    return parser.parse_args()


def main() -> None:
    """Download the L2-ARCTIC dataset and print follow-up commands."""

    args = parse_args()

    try:
        import kagglehub
    except ModuleNotFoundError:
        print("kagglehub is not installed in this Python environment.")
        print("\nInstall it with:")
        print("  venv/bin/pip install kagglehub")
        raise SystemExit(1)

    print("Downloading L2-ARCTIC dataset from KaggleHub...")
    print(f"Dataset id: {args.dataset_id}")
    print("This may take a while if Kaggle is still compressing or downloading the archive.")
    try:
        dataset_path = Path(kagglehub.dataset_download(args.dataset_id)).expanduser().resolve()
    except Exception as error:
        print("\nKaggleHub download failed.")
        print(f"Error: {error}")
        print("\nThings to check:")
        print("  1. The Kaggle dataset id is correct and public.")
        print("  2. Kaggle has finished preparing/compressing the dataset.")
        print("  3. Kaggle credentials are configured if the API requires them.")
        print("\nCredential options:")
        print("  export KAGGLE_USERNAME=your_username")
        print("  export KAGGLE_KEY=your_api_key")
        print("  # or place kaggle.json at ~/.kaggle/kaggle.json")
        print("\nYou can retry with:")
        print("python scripts/download_l2_arctic.py")
        raise SystemExit(1) from error

    print(f"\nPath to dataset files: {dataset_path}")
    print("\nDataset downloaded successfully.")
    print("\nVerify using:\n")
    print("python scripts/check_dataset.py \\")
    print(f"  --data-root {dataset_path}")
    print("\nTrain using:\n")
    print("python src/training/train_accent_classifier.py \\")
    print(f"  --data-root {dataset_path} \\")
    print("  --batch-size 16 \\")
    print("  --epochs 10")


if __name__ == "__main__":
    main()

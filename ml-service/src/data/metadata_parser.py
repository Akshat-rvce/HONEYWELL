"""Metadata parsing helpers for the L2-ARCTIC dataset."""

from __future__ import annotations

import csv
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


COMMON_METADATA_FILENAMES = (
    "speaker_info.csv",
    "speaker_info.tsv",
    "speaker_info.txt",
    "speakers.csv",
    "speakers.tsv",
    "metadata.csv",
    "metadata.tsv",
    "metadata.txt",
)


@dataclass(frozen=True)
class AudioMetadata:
    """Metadata for a single L2-ARCTIC audio file."""

    audio_path: Path
    speaker_id: str
    accent_label: str


def discover_wav_files(dataset_root: Path) -> list[Path]:
    """Return all WAV files under the dataset root in deterministic order."""

    return sorted(
        path
        for path in dataset_root.rglob("*")
        if path.is_file() and path.suffix.lower() == ".wav"
    )


def extract_speaker_id(audio_path: Path, dataset_root: Path) -> str:
    """Infer the L2-ARCTIC speaker ID from a WAV path."""

    relative_parts = audio_path.relative_to(dataset_root).parts

    if "wav" in relative_parts:
        wav_index = relative_parts.index("wav")
        if wav_index > 0:
            return relative_parts[wav_index - 1]

    if len(relative_parts) >= 2:
        return relative_parts[0]

    return audio_path.stem.split("_")[0]


def find_metadata_file(dataset_root: Path, metadata_path: Path | None = None) -> Path | None:
    """Find a speaker metadata file if one is available."""

    if metadata_path is not None:
        return metadata_path

    for filename in COMMON_METADATA_FILENAMES:
        candidate = dataset_root / filename
        if candidate.exists():
            return candidate

    return None


def parse_accent_mapping(metadata_file: Path | None) -> dict[str, str]:
    """Parse a speaker-to-accent mapping from CSV, TSV, or whitespace text."""

    if metadata_file is None or not metadata_file.exists():
        return {}

    with metadata_file.open("r", encoding="utf-8-sig", newline="") as file_obj:
        sample = file_obj.read(2048)
        file_obj.seek(0)

        delimiter = _detect_delimiter(metadata_file, sample)
        if delimiter is None:
            return _parse_whitespace_metadata(file_obj)

        reader = csv.DictReader(file_obj, delimiter=delimiter)
        if not reader.fieldnames:
            return {}

        speaker_column = _find_column(reader.fieldnames, ("speaker_id", "speaker", "id"))
        accent_column = _find_column(
            reader.fieldnames,
            ("accent", "accent_label", "l1", "native_language", "language"),
        )

        if speaker_column is None or accent_column is None:
            return {}

        return {
            row[speaker_column].strip(): row[accent_column].strip()
            for row in reader
            if row.get(speaker_column, "").strip() and row.get(accent_column, "").strip()
        }


def build_l2_arctic_metadata(
    dataset_root: str | Path,
    metadata_path: str | Path | None = None,
) -> list[AudioMetadata]:
    """Build per-file metadata records for an L2-ARCTIC dataset directory."""

    root = Path(dataset_root).expanduser().resolve()
    if not root.exists():
        raise FileNotFoundError(f"Dataset root does not exist: {root}")

    explicit_metadata_path = (
        Path(metadata_path).expanduser().resolve() if metadata_path is not None else None
    )
    accent_mapping = parse_accent_mapping(find_metadata_file(root, explicit_metadata_path))
    wav_files = discover_wav_files(root)

    return [
        AudioMetadata(
            audio_path=audio_path,
            speaker_id=speaker_id,
            accent_label=accent_mapping.get(speaker_id, "unknown"),
        )
        for audio_path in wav_files
        for speaker_id in [extract_speaker_id(audio_path, root)]
    ]


def summarize_metadata(records: Iterable[AudioMetadata]) -> dict[str, object]:
    """Return dataset-level counts for speakers, files, and accents."""

    record_list = list(records)
    speaker_ids = {record.speaker_id for record in record_list}
    accent_distribution = Counter(record.accent_label for record in record_list)

    return {
        "num_speakers": len(speaker_ids),
        "num_audio_files": len(record_list),
        "accent_distribution": dict(sorted(accent_distribution.items())),
    }


def _detect_delimiter(metadata_file: Path, sample: str) -> str | None:
    """Infer a delimiter from file extension or content."""

    if metadata_file.suffix.lower() == ".csv":
        return ","
    if metadata_file.suffix.lower() == ".tsv":
        return "\t"

    try:
        return csv.Sniffer().sniff(sample, delimiters=",\t").delimiter
    except csv.Error:
        return None


def _find_column(fieldnames: Iterable[str], candidates: tuple[str, ...]) -> str | None:
    """Find a matching column name, ignoring case and surrounding whitespace."""

    normalized = {field.strip().lower(): field for field in fieldnames}
    for candidate in candidates:
        if candidate in normalized:
            return normalized[candidate]
    return None


def _parse_whitespace_metadata(file_obj) -> dict[str, str]:
    """Parse speaker metadata where values are separated by whitespace."""

    mapping: dict[str, str] = {}
    for line in file_obj:
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue

        parts = stripped.split()
        if len(parts) < 2 or parts[0].lower() in {"speaker", "speaker_id", "id"}:
            continue

        speaker_id = parts[0]
        accent_label = parts[1]
        mapping[speaker_id] = accent_label

    return mapping


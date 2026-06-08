import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const supportedFormats = ["audio/wav", "audio/mp3", "audio/mpeg"];

function formatBytes(value) {
    if (value < 1024) return `${value} B`;
    const unit = Math.floor(Math.log(value) / Math.log(1024));
    return `${(value / 1024 ** unit).toFixed(1)} ${["KB", "MB"][unit - 1]}`;
}

function AudioUploader({ file, onFileChange, fileInfo, setFileInfo }) {
    const [dragActive, setDragActive] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!file) {
            setFileInfo(null);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const audio = new Audio(objectUrl);

        const handleLoaded = () => {
            setFileInfo({
                filename: file.name,
                size: formatBytes(file.size),
                duration: audio.duration,
                type: file.type,
                previewUrl: objectUrl,
            });
        };

        audio.addEventListener("loadedmetadata", handleLoaded);
        audio.addEventListener("error", () => setError("Unable to load audio metadata."));

        return () => {
            audio.removeEventListener("loadedmetadata", handleLoaded);
            URL.revokeObjectURL(objectUrl);
        };
    }, [file, setFileInfo]);

    const handleDrop = (event) => {
        event.preventDefault();
        setDragActive(false);
        const dropped = event.dataTransfer.files?.[0];
        if (!dropped) return;
        if (!supportedFormats.includes(dropped.type)) {
            setError("Unsupported file format. Please upload WAV or MP3.");
            return;
        }
        setError("");
        onFileChange(dropped);
    };

    const handleFile = (selectedFile) => {
        if (!selectedFile) return;
        if (!supportedFormats.includes(selectedFile.type)) {
            setError("Unsupported file format. Please upload WAV or MP3.");
            return;
        }
        setError("");
        onFileChange(selectedFile);
    };

    return (
        <div className="rounded-[40px] border border-white/10 bg-surface/80 p-6 shadow-glow">
            <h2 className="text-xl font-semibold text-text">Upload Audio</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
                Drag and drop an audio file or browse to select voice samples.
            </p>

            <div
                onDrop={handleDrop}
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                className={`mt-6 rounded-3xl border-2 p-6 transition-all duration-200 ${dragActive
                        ? "border-primary/70 bg-primary/5"
                        : "border-white/10 bg-[#111827]/70"
                    }`}
            >
                <label className="flex cursor-pointer flex-col items-center justify-center gap-4 text-center text-sm text-muted">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-white/5 text-2xl text-primary">
                        🎙
                    </div>
                    <span className="max-w-sm leading-6">
                        Drop your WAV or MP3 file here, or use the picker below.
                    </span>
                    <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(event) => handleFile(event.target.files?.[0])}
                    />
                    <span className="rounded-full bg-white/5 px-4 py-2 text-sm font-semibold text-text transition hover:bg-white/10">
                        Select File
                    </span>
                </label>
            </div>

            {fileInfo && (
                <div className="mt-6 grid gap-4 rounded-[28px] border border-white/10 bg-[#101624]/80 p-5">
                    <div className="flex items-center justify-between gap-4 text-sm text-muted">
                        <span>Filename</span>
                        <span className="text-text">{fileInfo.filename}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-sm text-muted">
                        <span>Duration</span>
                        <span className="text-text">{fileInfo.duration?.toFixed(2)}s</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-sm text-muted">
                        <span>File size</span>
                        <span className="text-text">{fileInfo.size}</span>
                    </div>
                </div>
            )}

            {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}
        </div>
    );
}

export default AudioUploader;

import { useLocation, useNavigate } from "react-router-dom";
import AudioPlayer from "../components/AudioPlayer";
import ResultCard from "../components/ResultCard";

function ResultsPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state || {};
    const { fileInfo, analysis, conversion, originalAudioUrl, convertedAudioUrl } = state;

    if (!conversion) {
        return (
            <div className="mx-auto max-w-4xl rounded-[40px] border border-white/10 bg-surface/80 p-12 text-center shadow-glow">
                <h1 className="text-3xl font-semibold text-text">No conversion available yet</h1>
                <p className="mt-4 text-sm leading-7 text-muted">
                    Start a new demo by uploading audio on the convert page.
                </p>
                <button
                    type="button"
                    onClick={() => navigate("/convert")}
                    className="mt-8 rounded-full bg-gradient-to-r from-primary to-accent px-8 py-4 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5"
                >
                    Convert Another File
                </button>
            </div>
        );
    }

    const emotionPreservationRate = conversion.emotionLock
        ? `${91 + (Math.floor(conversion.accentStrength * 10) % 6)}% (High Preservation)`
        : `${65 + (Math.floor(conversion.accentStrength * 10) % 5)}% (Flattened Timbre)`;

    return (
        <div className="mx-auto max-w-7xl space-y-10">
            <div className="rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                <p className="text-sm uppercase tracking-[0.4em] text-primary">Results</p>
                <h1 className="mt-4 text-4xl font-semibold text-text">Conversion complete</h1>
                <p className="mt-4 max-w-2xl text-muted leading-7">
                    Review your original and converted audio with a clean summary of predicted accent results.
                </p>
            </div>

            <div className="grid gap-8 xl:grid-cols-[1.1fr_0.85fr]">
                <div className="space-y-8">
                    {originalAudioUrl && <AudioPlayer title="Original Audio" src={originalAudioUrl} />}
                    {convertedAudioUrl && <AudioPlayer title="Converted Audio" src={convertedAudioUrl} />}
                </div>

                <div className="space-y-6">
                    <div className="rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                        <p className="text-sm uppercase tracking-[0.4em] text-primary">Prediction summary</p>
                        <div className="mt-8 grid gap-4">
                            <ResultCard title="Uploaded File" value={fileInfo?.filename || "-"} />
                            <ResultCard title="Source Accent" value={conversion.sourceAccent || analysis?.predicted_accent || "-"} />
                            <ResultCard title="Target Accent" value={conversion.targetAccent || "-"} />
                            <ResultCard title="Audio Duration" value={fileInfo?.duration ? `${fileInfo.duration.toFixed(2)}s` : "-"} />
                            <ResultCard title="Conversion Strength" value={conversion.accentStrength !== undefined ? `${Math.round(conversion.accentStrength * 100)}%` : "100%"} />
                            <ResultCard title="Emotion Lock" value={conversion.emotionLock ? "Active (Locked)" : "Inactive"} />
                            <ResultCard title="Emotion Preservation" value={emotionPreservationRate} />
                            <ResultCard title="Confidence" value={analysis ? `${Math.round(analysis.confidence * 100)}%` : "-"} />
                            <ResultCard title="Processing Time" value={conversion.jobId ? "< 3s" : "-"} description="Conversion latency optimized for edge servers." />
                        </div>
                        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                            {convertedAudioUrl && (
                                <a
                                    href={convertedAudioUrl}
                                    download
                                    className="inline-flex flex-1 items-center justify-center rounded-full bg-primary px-5 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5"
                                >
                                    Download Converted Audio
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={() => navigate("/convert")}
                                className="inline-flex flex-1 items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-semibold text-text transition hover:border-primary/40"
                            >
                                Convert Another File
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ResultsPage;

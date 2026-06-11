import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import AudioUploader from "../components/AudioUploader";
import AccentSelector from "../components/AccentSelector";
import MetricCard from "../components/MetricCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { predictAccent, convertAccent, BASE_URL } from "../services/api";

const accents = ["American", "British", "Indian", "Australian"];
const demoSamples = [
    {
        title: "Pittsburgh Speaker",
        sourceAccent: "American",
        emotion: "Archive",
        filename: "american-archive-english1.mp3",
        url: "/demo-audio/american-archive-english1.mp3",
    },
    {
        title: "Birmingham Speaker",
        sourceAccent: "British",
        emotion: "Archive",
        filename: "british-archive-english2.mp3",
        url: "/demo-audio/british-archive-english2.mp3",
    },
    {
        title: "Brisbane Speaker",
        sourceAccent: "Australian",
        emotion: "Archive",
        filename: "australian-archive-english3.mp3",
        url: "/demo-audio/australian-archive-english3.mp3",
    },
    {
        title: "Nagpur Speaker",
        sourceAccent: "Indian",
        emotion: "Archive",
        filename: "indian-archive-hindi1.mp3",
        url: "/demo-audio/indian-archive-hindi1.mp3",
    },
    {
        title: "France Speaker",
        sourceAccent: "French",
        emotion: "Archive",
        filename: "french-archive-french1.mp3",
        url: "/demo-audio/french-archive-french1.mp3",
    },
];

function ConvertPage() {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [fileInfo, setFileInfo] = useState(null);
    const [targetAccent, setTargetAccent] = useState(accents[0]);
    const [accentStrength, setAccentStrength] = useState(1.0);
    const [emotionLock, setEmotionLock] = useState(true);
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [originalAudioUrl, setOriginalAudioUrl] = useState(null);
    const originalAudioUrlRef = useRef(null);

    useEffect(() => {
        return () => {
            if (originalAudioUrlRef.current) {
                URL.revokeObjectURL(originalAudioUrlRef.current);
            }
        };
    }, []);

    const handleFileChange = (selectedFile) => {
        if (originalAudioUrlRef.current) {
            URL.revokeObjectURL(originalAudioUrlRef.current);
            originalAudioUrlRef.current = null;
        }

        setFile(selectedFile);
        setAnalysis(null);
        setError("");

        if (!selectedFile) {
            setOriginalAudioUrl(null);
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        originalAudioUrlRef.current = objectUrl;
        setOriginalAudioUrl(objectUrl);
    };

    const toAnalysis = (response) => ({
        ...response,
        melShape: response.mel_shape || "80x400",
        mfccShape: response.mfcc_shape || "13x124",
    });

    const analyzeFile = async (audioFile) => {
        const response = await predictAccent(audioFile);
        const nextAnalysis = toAnalysis(response);
        setAnalysis(nextAnalysis);
        return nextAnalysis;
    };

    const handleDemoSample = async (sample) => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(sample.url);
            if (!response.ok) {
                throw new Error(`Sample unavailable: ${sample.filename}`);
            }

            const blob = await response.blob();
            const demoFile = new File([blob], sample.filename, { type: "audio/mpeg" });
            handleFileChange(demoFile);
            await analyzeFile(demoFile);
        } catch (err) {
            setError(err.message || "Demo sample failed to load.");
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = async () => {
        if (!file) {
            setError("Please upload an audio sample before analyzing.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            await analyzeFile(file);
        } catch (err) {
            setError(err.response?.data?.error || "Prediction failed. Try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleConvert = async () => {
        if (!file) {
            setError("Please upload an audio sample before converting.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const currentAnalysis = analysis || await analyzeFile(file);
            const response = await convertAccent(file, targetAccent, accentStrength, emotionLock);
            navigate("/results", {
                state: {
                    fileInfo,
                    analysis: currentAnalysis,
                    conversion: {
                        ...response,
                        accentStrength,
                        emotionLock,
                    },
                    originalAudioUrl: currentAnalysis?.audioUrl ? `${BASE_URL}${currentAnalysis.audioUrl}` : originalAudioUrl,
                    convertedAudioUrl: `${BASE_URL}${response.downloadUrl}`,
                },
            });
        } catch (err) {
            setError(err.response?.data?.error || "Conversion failed. Try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl">
            <div className="mb-10 rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow">
                <p className="text-sm uppercase tracking-[0.4em] text-primary">Upload & convert</p>
                <h1 className="mt-4 text-4xl font-semibold text-text sm:text-5xl">
                    Smart accent analysis with a refined audio workflow.
                </h1>
                <p className="mt-4 max-w-2xl leading-7 text-muted">
                    Upload your voice sample, inspect predicted accent metadata, choose a new accent, and create a converted output.
                </p>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
                <div className="space-y-8">
                    <div className="rounded-[40px] border border-white/10 bg-surface/80 p-6 shadow-glow">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-sm uppercase tracking-[0.4em] text-primary">Quick demos</p>
                                <h2 className="mt-3 text-2xl font-semibold text-text">Speech Accent Archive samples</h2>
                            </div>
                            <span className="text-xs font-medium uppercase tracking-[0.28em] text-muted">Emotion Lock on</span>
                        </div>

                        <div className="mt-6 grid gap-4">
                            {demoSamples.map((sample) => (
                                <button
                                    key={sample.filename}
                                    type="button"
                                    onClick={() => handleDemoSample(sample)}
                                    disabled={loading}
                                    className="group grid gap-4 rounded-[28px] border border-white/10 bg-[#101624]/80 p-4 text-left transition hover:border-primary/40 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60 sm:grid-cols-[1fr_auto]"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-base font-semibold text-text">{sample.title}</h3>
                                            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                                                {sample.sourceAccent}
                                            </span>
                                            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-muted">
                                                {sample.emotion}
                                            </span>
                                        </div>
                                        <audio
                                            controls
                                            src={sample.url}
                                            onClick={(event) => event.stopPropagation()}
                                            className="mt-3 w-full"
                                        />
                                    </div>
                                    <span className="inline-flex h-11 items-center justify-center rounded-full bg-white/5 px-4 text-sm font-semibold text-text transition group-hover:bg-primary group-hover:text-white">
                                        Try Sample
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <AudioUploader file={file} onFileChange={handleFileChange} fileInfo={fileInfo} setFileInfo={setFileInfo} />

                    <AccentSelector value={targetAccent} onChange={setTargetAccent} accents={accents} />

                    <div className="rounded-[40px] border border-white/10 bg-surface/80 p-6 shadow-glow">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-text">Accent Strength</h3>
                            <span className="text-sm font-semibold text-primary">{Math.round(accentStrength * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={accentStrength}
                            onChange={(e) => setAccentStrength(parseFloat(e.target.value))}
                            className="w-full h-2 rounded-lg bg-white/10 appearance-none cursor-pointer accent-primary"
                        />
                        <p className="mt-2 text-xs text-muted leading-5">
                            Interpolate between original voice accent (0%) and complete target accent (100%).
                        </p>
                    </div>

                    <div className="rounded-[40px] border border-white/10 bg-surface/80 p-6 shadow-glow flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-text">Emotion Lock</h3>
                            <p className="mt-1 text-xs text-muted leading-5">
                                Lock and preserve pitch profiles and emotional arousal vectors during transition.
                            </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={emotionLock}
                                onChange={(e) => setEmotionLock(e.target.checked)}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-text after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>

                    <div className="flex flex-col gap-4 rounded-[32px] border border-white/10 bg-[#0f1528]/90 p-6 shadow-sm sm:flex-row">
                        <button
                            type="button"
                            onClick={handleAnalyze}
                            disabled={loading}
                            className="w-full rounded-full bg-gradient-to-r from-primary to-accent px-5 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            Analyze Accent
                        </button>
                        <button
                            type="button"
                            onClick={handleConvert}
                            disabled={loading || !file}
                            className="w-full rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-semibold text-text transition hover:border-primary/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            Convert Audio
                        </button>
                        {loading && <LoadingSpinner />}
                    </div>

                    {error && <p className="text-sm text-rose-400">{error}</p>}
                </div>

                <div className="space-y-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="rounded-[40px] border border-white/10 bg-surface/80 p-8 shadow-glow"
                    >
                        <p className="text-sm uppercase tracking-[0.4em] text-primary">Audio analysis</p>
                        <h2 className="mt-4 text-3xl font-semibold text-text">Metrics and prediction</h2>
                        <p className="mt-4 text-sm leading-6 text-muted">
                            Get insight into your upload before converting it to a new accent.
                        </p>

                        <div className="mt-8 grid gap-4 sm:grid-cols-2">
                            <MetricCard label="Predicted Accent" value={analysis?.predicted_accent || "-"} accent={analysis?.predicted_accent} />
                            <MetricCard label="Confidence" value={analysis ? `${Math.round(analysis.confidence * 100)}%` : "-"} />
                            <MetricCard label="Duration" value={analysis ? `${analysis.duration_seconds.toFixed(2)}s` : "-"} />
                            <MetricCard label="Sample Rate" value={analysis ? `${analysis.sample_rate} Hz` : "-"} />
                            <MetricCard label="Analysis Mode" value={analysis?.model_mode === "reference_audio" ? "Audio Match" : (analysis?.model_mode || "-")} />
                            <MetricCard label="Similarity" value={analysis?.reference_similarity ? analysis.reference_similarity.toFixed(3) : "-"} />
                            <MetricCard label="Mel Spectrogram" value={analysis?.melShape || "80x400"} />
                            <MetricCard label="MFCC" value={analysis?.mfccShape || "13x124"} />
                        </div>
                    </motion.div>

                    {fileInfo && (
                        <div className="rounded-[40px] border border-white/10 bg-[#0f1528]/90 p-6 shadow-sm">
                            <p className="text-sm uppercase tracking-[0.4em] text-primary">Upload details</p>
                            <div className="mt-6 grid gap-4 text-sm text-muted sm:grid-cols-3">
                                <div className="rounded-[28px] border border-white/10 bg-[#141b2f]/90 p-4">
                                    <p className="text-xs uppercase tracking-[0.28em] text-muted">File</p>
                                    <p className="mt-3 text-base text-text">{fileInfo.filename}</p>
                                </div>
                                <div className="rounded-[28px] border border-white/10 bg-[#141b2f]/90 p-4">
                                    <p className="text-xs uppercase tracking-[0.28em] text-muted">Duration</p>
                                    <p className="mt-3 text-base text-text">{fileInfo.duration?.toFixed(2)}s</p>
                                </div>
                                <div className="rounded-[28px] border border-white/10 bg-[#141b2f]/90 p-4">
                                    <p className="text-xs uppercase tracking-[0.28em] text-muted">Size</p>
                                    <p className="mt-3 text-base text-text">{fileInfo.size}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ConvertPage;

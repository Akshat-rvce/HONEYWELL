import { useState } from "react";
import axios from "axios";

const BACKEND_URL = "http://localhost:5000";
const ACCENT_OPTIONS = ["American", "British", "Indian", "Australian"];

function AccentShiftDemo() {
    const [file, setFile] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [conversion, setConversion] = useState(null);
    const [targetAccent, setTargetAccent] = useState(ACCENT_OPTIONS[0]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const resetState = () => {
        setPrediction(null);
        setConversion(null);
        setError("");
    };

    const handleFileChange = (event) => {
        setFile(event.target.files?.[0] ?? null);
        resetState();
    };

    const handlePredict = async () => {
        if (!file) {
            setError("Please select an audio file first.");
            return;
        }

        setLoading(true);
        setError("");
        setPrediction(null);
        setConversion(null);

        try {
            const formData = new FormData();
            formData.append("audio", file);

            const response = await axios.post(`${BACKEND_URL}/api/predict-accent`, formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            setPrediction(response.data);
        } catch (err) {
            setError(err.response?.data?.error || "Prediction request failed.");
        } finally {
            setLoading(false);
        }
    };

    const handleConvert = async () => {
        if (!file) {
            setError("Please select an audio file first.");
            return;
        }

        if (!targetAccent) {
            setError("Please select a target accent.");
            return;
        }

        setLoading(true);
        setError("");
        setConversion(null);

        try {
            const formData = new FormData();
            formData.append("audio", file);
            formData.append("targetAccent", targetAccent);

            const response = await axios.post(`${BACKEND_URL}/api/convert`, formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            setConversion(response.data);
        } catch (err) {
            setError(err.response?.data?.error || "Conversion request failed.");
        } finally {
            setLoading(false);
        }
    };

    const originalAudioUrl = prediction?.audioUrl ? `${BACKEND_URL}${prediction.audioUrl}` : null;
    const convertedAudioUrl = conversion?.downloadUrl ? `${BACKEND_URL}${conversion.downloadUrl}` : null;

    return (
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px", fontFamily: "Arial, sans-serif" }}>
            <h1 style={{ marginBottom: 12 }}>Accent Shift Demo</h1>
            <p style={{ color: "#555", marginBottom: 24 }}>
                Upload a short audio file, get a mock accent prediction, and convert it to a target accent.
            </p>

            <div style={{ marginBottom: 24, padding: 20, border: "1px solid #ddd", borderRadius: 12, background: "#f9f9f9" }}>
                <label style={{ display: "block", marginBottom: 12, fontWeight: 600 }}>
                    Choose Audio File
                </label>
                <input type="file" accept="audio/*" onChange={handleFileChange} />

                <div style={{ marginTop: 18, display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <button onClick={handlePredict} disabled={loading || !file} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#1a73e8", color: "white", cursor: loading || !file ? "not-allowed" : "pointer" }}>
                        Predict Accent
                    </button>
                    <select value={targetAccent} onChange={(event) => setTargetAccent(event.target.value)} style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #ccc" }}>
                        {ACCENT_OPTIONS.map((accent) => (
                            <option key={accent} value={accent}>{accent}</option>
                        ))}
                    </select>
                    <button onClick={handleConvert} disabled={loading || !file} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#0f9d58", color: "white", cursor: loading || !file ? "not-allowed" : "pointer" }}>
                        Convert Accent
                    </button>
                </div>

                {loading && <p style={{ marginTop: 16, color: "#444" }}>Processing...</p>}
                {error && <p style={{ marginTop: 16, color: "#c62828" }}>{error}</p>}
            </div>

            {prediction && (
                <section style={{ marginBottom: 24, padding: 20, border: "1px solid #e2e8f0", borderRadius: 12 }}>
                    <h2 style={{ marginTop: 0 }}>Prediction Results</h2>
                    <dl style={{ display: "grid", gap: "10px", gridTemplateColumns: "1fr 1fr" }}>
                        <div><strong>File Name:</strong><br />{prediction.filename}</div>
                        <div><strong>Duration:</strong><br />{prediction.duration_seconds}s</div>
                        <div><strong>Sample Rate:</strong><br />{prediction.sample_rate} Hz</div>
                        <div><strong>Predicted Accent:</strong><br />{prediction.predicted_accent}</div>
                        <div><strong>Confidence:</strong><br />{Math.round(prediction.confidence * 100)}%</div>
                        <div><strong>Target Accent:</strong><br />{targetAccent}</div>
                    </dl>

                    {originalAudioUrl && (
                        <div style={{ marginTop: 20 }}>
                            <strong>Original Audio</strong>
                            <audio controls src={originalAudioUrl} style={{ display: "block", marginTop: 10, width: "100%" }} />
                        </div>
                    )}
                </section>
            )}

            {conversion && (
                <section style={{ marginBottom: 24, padding: 20, border: "1px solid #e2e8f0", borderRadius: 12, background: "#f4f8ff" }}>
                    <h2 style={{ marginTop: 0 }}>Conversion Output</h2>
                    <p><strong>Job ID:</strong> {conversion.jobId}</p>
                    <p><strong>Status:</strong> {conversion.status}</p>
                    <p><strong>Source Accent:</strong> {conversion.sourceAccent}</p>
                    <p><strong>Target Accent:</strong> {conversion.targetAccent}</p>

                    {convertedAudioUrl && (
                        <div>
                            <strong>Converted Audio</strong>
                            <audio controls src={convertedAudioUrl} style={{ display: "block", marginTop: 10, width: "100%" }} />
                            <a href={convertedAudioUrl} download style={{ display: "inline-block", marginTop: 12, padding: "10px 16px", background: "#1a73e8", color: "white", borderRadius: 8, textDecoration: "none" }}>
                                Download Output
                            </a>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

export default AccentShiftDemo;

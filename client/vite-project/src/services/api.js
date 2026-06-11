import axios from "axios";

export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const client = axios.create({
    baseURL: BASE_URL,
    timeout: 30000,
    headers: {
        Accept: "application/json",
    },
});

export async function predictAccent(audioFile) {
    const formData = new FormData();
    formData.append("audio", audioFile);

    const response = await client.post("/api/predict-accent", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
}

export async function convertAccent(audioFile, targetAccent, accentStrength = 1.0, emotionLock = true) {
    const formData = new FormData();
    formData.append("audio", audioFile);
    formData.append("targetAccent", targetAccent);
    formData.append("accentStrength", accentStrength.toString());
    formData.append("emotionLock", emotionLock.toString());

    const response = await client.post("/api/convert", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
}


const express = require("express");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const uploadsDir = path.join(__dirname, "../../storage/uploads");
const outputsDir = path.join(__dirname, "../../storage/outputs");
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(outputsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
        const safeName = file.originalname.replace(/\s+/g, "_");
        cb(null, `${Date.now()}-${safeName}`);
    }
});

const upload = multer({ storage });
const mlServiceUrl = "http://127.0.0.1:8000";

async function forwardToMlService(endpoint, file, fields = {}) {
    const formData = new FormData();
    formData.append("audio", fs.createReadStream(file.path), file.originalname);

    Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value.toString());
        }
    });

    const response = await axios.post(`${mlServiceUrl}${endpoint}`, formData, {
        headers: formData.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
    });

    return response.data;
}

router.post("/predict-accent", upload.single("audio"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "Audio file is required" });
    }

    try {
        const mlResponse = await forwardToMlService("/predict-accent", req.file);

        return res.json({
            filename: req.file.originalname,
            savedFilename: req.file.filename,
            audioUrl: `/audio/${encodeURIComponent(req.file.filename)}`,
            ...mlResponse,
        });
    } catch (error) {
        return res.status(500).json({
            error: error.response?.data?.detail || error.message || "Prediction failed",
        });
    }
});

router.post("/convert", upload.single("audio"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "Audio file is required" });
    }

    const { targetAccent } = req.body;
    if (!targetAccent) {
        return res.status(400).json({ error: "targetAccent is required" });
    }

    try {
        const mlResponse = await forwardToMlService("/convert", req.file, {
            targetAccent,
        });

        const outputFilename = `converted-${Date.now()}-${req.file.filename}`;
        const outputPath = path.join(outputsDir, outputFilename);
        await fs.promises.copyFile(req.file.path, outputPath);

        return res.json({
            jobId: mlResponse.jobId || `job-${Date.now()}`,
            status: mlResponse.status || "completed",
            sourceAccent: mlResponse.sourceAccent || "Hindi",
            targetAccent,
            downloadUrl: `/audio/${encodeURIComponent(outputFilename)}`,
        });
    } catch (error) {
        return res.status(500).json({
            error: error.response?.data?.detail || error.message || "Conversion failed",
        });
    }
});

module.exports = router;

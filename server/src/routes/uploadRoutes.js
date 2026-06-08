const express = require("express");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

const router = express.Router();

const upload = multer({
    dest: "uploads/"
});

router.post(
    "/audio",
    upload.single("audio"),
    async (req, res) => {

        try {

            const formData = new FormData();

            formData.append(
                "file",
                fs.createReadStream(req.file.path),
                req.file.originalname
            );

            const response = await axios.post(
                "http://127.0.0.1:8000/upload",
                formData,
                {
                    headers: formData.getHeaders()
                }
            );

            res.json(response.data);

        } catch (err) {

            res.status(500).json({
                error: err.message
            });
        }
    }
);

module.exports = router;

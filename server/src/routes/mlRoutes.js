const express = require("express");
const axios = require("axios");

const router = express.Router();

router.get("/status", async (req, res) => {
  try {
    const response = await axios.get(
      "http://127.0.0.1:8000/health"
    );

    res.json(response.data);
  } catch (error) {
    res.status(500).json({
      error: "Cannot connect to ML service",
    });
  }
});

module.exports = router;
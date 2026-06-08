const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const mlRoutes = require("./src/routes/mlRoutes");
const uploadRoutes = require("./src/routes/uploadRoutes");
const inferenceRoutes = require("./src/routes/inferenceRoutes");

const app = express();
const storageRoot = path.join(__dirname, "storage");
const uploadsRoot = path.join(storageRoot, "uploads");
const outputsRoot = path.join(storageRoot, "outputs");

fs.mkdirSync(uploadsRoot, { recursive: true });
fs.mkdirSync(outputsRoot, { recursive: true });

app.use(cors());
app.use(express.json());

app.use("/api/ml", mlRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api", inferenceRoutes);

app.get("/audio/:filename", (req, res) => {
  const filename = path.basename(req.params.filename);
  const uploadPath = path.join(uploadsRoot, filename);
  const outputPath = path.join(outputsRoot, filename);

  if (fs.existsSync(outputPath)) {
    return res.sendFile(outputPath);
  }

  if (fs.existsSync(uploadPath)) {
    return res.sendFile(uploadPath);
  }

  return res.status(404).json({ error: "Audio file not found" });
});

app.get("/", (req, res) => {
  res.send("Express Running");
});

app.listen(5000, () => {
  console.log("http://localhost:5000");
});
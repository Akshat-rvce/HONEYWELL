import { useState } from "react";
import axios from "axios";

function App() {

  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");

  const uploadAudio = async () => {
    if (!file) {
      setMessage("Please select a WAV file");
      return;
    }

    const isWavFile =
      file.type === "audio/wav" ||
      file.type === "audio/x-wav" ||
      file.name.toLowerCase().endsWith(".wav");

    if (!isWavFile) {
      setMessage("Please upload a .wav file");
      return;
    }

    const formData = new FormData();

    formData.append("audio", file);

    try {

      const response = await axios.post(
        "http://localhost:5000/api/upload/audio",
        formData
      );

      console.log(response.data);
      setMessage("Upload Successful");

    } catch (error) {

      console.error("Upload failed:", error);
      setMessage("Upload Failed");
    }
  };

  return (
    <div style={{ padding: "40px" }}>

      <h1>Accent Shift</h1>

      <input
        type="file"
        accept=".wav,audio/wav,audio/x-wav"
        onChange={(e) =>
          setFile(e.target.files[0])
        }
      />

      <br />
      <br />

      <button onClick={uploadAudio}>
        Upload Audio
      </button>

      <h3>{message}</h3>

    </div>
  );
}

export default App;

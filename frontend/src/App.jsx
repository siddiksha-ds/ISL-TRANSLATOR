
import { useRef, useState, useEffect } from "react";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("sign");
  const [cameraOn, setCameraOn] = useState(false);
  const [message, setMessage] = useState("");
  const [translatedText, setTranslatedText] = useState("");

  const [recognizedText, setRecognizedText] = useState("");
  const [sentence, setSentence] = useState([]);
  const [confidence, setConfidence] = useState(null);
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionMessage, setRecognitionMessage] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const avatarFrameRef = useRef(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

useEffect(() => {
  if (!recognizedText.trim()) return;

  const speech = new SpeechSynthesisUtterance(recognizedText);
  speech.lang = "en-IN";
  speech.rate = 0.9;

  speech.onstart = () => setIsSpeaking(true);
  speech.onend = () => setIsSpeaking(false);
  speech.onerror = () => setIsSpeaking(false);

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);

  return () => window.speechSynthesis.cancel();
}, [recognizedText]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
      });

      streamRef.current = stream;
      videoRef.current.srcObject = stream;

      await videoRef.current.play();

      setCameraOn(true);
      setRecognitionMessage("Camera started. Show a trained sign.");
      setRecognizedText("");
      setConfidence(null);
    } catch (error) {
      console.error("Camera error:", error);
      alert("Please allow camera access to continue.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
    setRecognitionMessage("Camera stopped.");
  };

  // Capture webcam image and send it to FastAPI
  const recognizeSign = async () => {
    if (!videoRef.current || videoRef.current.videoWidth === 0) {
      setRecognitionMessage("Please start the camera first.");
      return;
    }

    setRecognizing(true);
    setRecognitionMessage("Recognizing sign...");

    try {
      const video = videoRef.current;

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        throw new Error("Could not capture webcam image.");
      }

      const formData = new FormData();
      formData.append("file", blob, "webcam.jpg");

      const response = await fetch(
        "http://127.0.0.1:8000/predict-sign",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Backend request failed.");
      }

      if (data.success) {
        setRecognizedText(data.prediction);
        setConfidence(data.confidence);
        setSentence((previous) => [...previous, data.prediction]);
        setRecognitionMessage(data.message);

      } else {
        setRecognizedText("");
        setConfidence(null);
        setRecognitionMessage(data.message || "Sign not recognized.");
      }
    } catch (error) {
  console.error("Recognition error:", error);
  setRecognitionMessage("Recognition failed: " + error.message);
} finally {
      setRecognizing(false);
    }
  };

  // Send typed text to the 3D avatar
  const sendMessage = () => {
    const cleanText = message.trim();

    if (!cleanText) return;

    setTranslatedText(cleanText);

    avatarFrameRef.current?.contentWindow?.postMessage(
      {
        type: "ISL_TRANSLATE_TEXT",
        text: cleanText,
      },
      "http://localhost:3000"
    );

    setMessage("");
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>🤟 ISL Connect</h2>
        <p className="tagline">Breaking communication barriers</p>

        <button
          className={activeTab === "sign" ? "nav-btn active" : "nav-btn"}
          onClick={() => setActiveTab("sign")}
        >
          📷 Sign to Text
        </button>

        <button
          className={activeTab === "text" ? "nav-btn active" : "nav-btn"}
          onClick={() => setActiveTab("text")}
        >
          💬 Text to Sign
        </button>

        <div className="sidebar-bottom">
          <p>AI Powered Communication</p>
          <small>Indian Sign Language</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Welcome to ISL Connect</h1>
            <p>Communicate without barriers.</p>
          </div>

          <span className="status">● System Ready</span>
        </header>

        {activeTab === "sign" ? (
          <section className="workspace">
            <div className="section-heading">
              <h2>Sign Language to Text</h2>
              <p>Show your signs in front of the camera.</p>
            </div>

            <div className="content-grid">
              <div className="panel camera-panel">
                <h3>📷 Camera Preview</h3>

                <div className="camera-box">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                  />

                  {!cameraOn && (
                    <div className="camera-placeholder">
                      <span>📹</span>
                      <p>Camera preview will appear here</p>
                    </div>
                  )}
                </div>

                <div className="button-row">
                  <button
                    className="primary-btn"
                    onClick={startCamera}
                    disabled={cameraOn}
                  >
                    Start Camera
                  </button>

                  <button
                    className="secondary-btn"
                    onClick={stopCamera}
                    disabled={!cameraOn}
                  >
                    Stop Camera
                  </button>
                </div>

                <button
                  className="primary-btn"
                  onClick={recognizeSign}
                  disabled={!cameraOn || recognizing}
                  style={{ marginTop: "12px", width: "100%" }}
                >
                  {recognizing ? "Recognizing..." : "🤟 Recognize Sign"}
                </button>
              </div>

              <div className="panel output-panel">
                <h3>📝 Recognized Text</h3>

                <div className="output-box">
                  {recognizedText ? (
                    <>
                      <h2>{recognizedText}</h2>
                      <button
  className="primary-btn"
  onClick={() => {
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(recognizedText);
    speech.lang = "en-IN";
    window.speechSynthesis.speak(speech);
  }}
>
  🔊 Speak Again
</button>
                      <p>
                        Confidence:{" "}
                        {confidence !== null
                          ? `${(confidence * 100).toFixed(2)}%`
                          : "N/A"}
                      </p>
                    </>
                  ) : (
                    <p>
                      Your recognized sign language will appear here.
                    </p>
                  )}
                </div>

                <div className="info-text"></div>
                  {sentence.length > 0 && (
  <div className="output-box">
    <h3>📝 Complete Sentence</h3>
    <h2>{sentence.join(" ")}</h2>
    <button
  className="primary-btn"
  onClick={() => {
    const speech = new SpeechSynthesisUtterance(
      sentence.join(" ")
    );
    speech.lang = "en-IN";
    speech.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  }}
>
  🔊 Speak Complete Sentence
  <button
  className="secondary-btn"
  onClick={() => {
    setSentence([]);
    setRecognizedText("");
    setConfidence(null);
    window.speechSynthesis.cancel();
  }}
>
  🗑️ Clear Sentence
</button>
</button>
  </div>
)}
                  {recognitionMessage ||
                    "Start your camera and click Recognize Sign."}
                
              </div>
            </div>
          </section>
        ) : (
          <section className="workspace">
            <div className="section-heading">
              <h2>Text to Sign Language</h2>
              <p>Type a message to communicate using ISL.</p>
            </div>

            <div className="panel text-panel">
              <h3>💬 Enter Your Message</h3>

              <textarea
                placeholder="Type your message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />

              <button
                className="primary-btn"
                onClick={sendMessage}
                disabled={!message.trim()}
              >
                Convert to Sign
              </button>

              <div className="avatar-box">
                <h3>🤟 Sign Language Avatar</h3>

                {translatedText && (
                  <p>Your message: {translatedText}</p>
                )}

                <iframe
                  ref={avatarFrameRef}
                  src="http://localhost:3000"
                  title="ISL 3D Avatar"
                  style={{
                    width: "100%",
                    height: "500px",
                    border: "none",
                    borderRadius: "12px",
                  }}
                />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;

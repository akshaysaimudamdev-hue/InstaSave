
import { useState } from "react";
import {
  Download, Link2, Clipboard, X,
  ShieldCheck, Zap, Music2, Video, ChevronDown,
  Menu, ArrowRight
} from "lucide-react";
import "./App.css";

function App() {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState("mp4");
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
const [videoBlob, setVideoBlob] = useState(null);
const [previewLoading, setPreviewLoading] = useState(false);

 const handlePaste = async () => {
  try {
    const text = (await navigator.clipboard.readText()).trim();

    setUrl(text);
    setMessage("");

    if (/^https?:\/\/(www\.)?(m\.)?instagram\.com\//i.test(text)) {
      loadPreview(text);
    } else {
      setMessage("Please copy a valid Instagram Reel link.");
    }
  } catch {
    setMessage("Please paste your link manually.");
  }
};
  const loadPreview = async (reelUrl) => {
  setPreviewLoading(true);
  setMessage("");
  setVideoBlob(null);

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
  }

  try {
    const response = await fetch("http://127.0.0.1:8000/api/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: reelUrl }),
    });

    if (!response.ok) {
      throw new Error("Unable to load video preview.");
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    setVideoBlob(blob);
    setPreviewUrl(objectUrl);
    setMessage("Video preview ready!");
  } catch (error) {
    setMessage(error.message);
  } finally {
    setPreviewLoading(false);
  }
};
const handleDownload = async () => {
  if (!url.trim()) {
    setMessage("Please paste an Instagram Reel URL.");
    return;
  }

  setLoading(true);
  setMessage("");

  try {
    let blob;

    // Reuse the existing preview for MP4
    if (format === "mp4" && videoBlob) {
      blob = videoBlob;
    } else {
      const response = await fetch("http://127.0.0.1:8000/api/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: url.trim(),
          format: format,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Download failed");
      }

      blob = await response.blob();
    }

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `instasave.${format}`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(downloadUrl);

    setMessage("Download completed successfully!");
  } catch (error) {
    setMessage(error.message || "Something went wrong.");
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="app">
      <nav className="navbar">
        <a href="#" className="brand">
          <span className="brand-icon"><Download size={23} /></span>
          <span>Insta<span className="purple">Save</span></span>
        </a>

        <div className={`nav-links ${menuOpen ? "show" : ""}`}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#how" onClick={() => setMenuOpen(false)}>How to use</a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
        </div>

        <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)}>
          <Menu size={23} />
        </button>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="badge">
            <span className="badge-dot"></span>
            SIMPLE · FAST · FREE
          </div>

          <h1>
            Download Instagram<br />
            <span className="gradient-text">Reels & Videos</span>
          </h1>

          <p className="hero-description">
            Save videos and audio you own or have permission to download.
            Simple, fast and free.
          </p>

          <div className="download-card">
            <div className="input-label">PASTE INSTAGRAM LINK</div>

            <div className="input-wrapper">
              <Link2 size={20} className="input-icon" />

              <input
                type="url"
                placeholder="https://www.instagram.com/reel/..."
                value={url}
                onChange={(e) => {
  setUrl(e.target.value);
  setMessage("");

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setVideoBlob(null);
  }
}}
              />
              

              {url && (
                <button className="clear-button" onClick={() => {
                  setUrl("");
                  setMessage("");
                }}>
                  <X size={18} />
                </button>
              )}

              <button className="paste-button" onClick={handlePaste}>
                <Clipboard size={16} /> Paste
              </button>
            </div>
            {previewLoading && (
  <div className="message">
    Loading video preview...
  </div>
)}

{previewUrl && (
  <div className="video-preview-container">
    <h3>Video Preview</h3>

    <video
      src={previewUrl}
      controls
      playsInline
      className="video-preview"
    />

    <p>Your video is ready!</p>
  </div>
)}

            <div className="format-heading">SELECT FORMAT</div>

            <div className="format-options">
              <button
                className={`format-option ${format === "mp4" ? "selected" : ""}`}
                onClick={() => setFormat("mp4")}
              >
                <Video size={19} />
                <span>MP4 Video</span>
                <span className="radio"></span>
              </button>

              <button
                className={`format-option ${format === "mp3" ? "selected" : ""}`}
                onClick={() => setFormat("mp3")}
              >
                <Music2 size={19} />
                <span>MP3 Audio</span>
                <span className="radio"></span>
              </button>
            </div>

            <button
              className="download-button"
              onClick={handleDownload}
              disabled={loading}
            >
              <Download size={19} />
              {loading ? "Processing..." : `Download ${format.toUpperCase()}`}
              <ArrowRight size={18} />
            </button>

            {message && <div className="message">{message}</div>}

            <div className="privacy-note">
              <ShieldCheck size={15} />
              No login required · Respect content ownership
            </div>
          </div>

          <div className="features">
            <div><Zap size={18} /><span>Easy to use</span></div>
            <div><ShieldCheck size={18} /><span>Privacy focused</span></div>
            <div><Download size={18} /><span>Free to use</span></div>
          </div>
        </section>

        <section className="how-section" id="how">
          <div className="section-heading">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>Download in 3 simple steps</h2>
            <p>No complicated process. Just paste, choose and save.</p>
          </div>

          <div className="steps">
            <div className="step-card">
              <div className="step-number">01</div>
              <Link2 size={27} />
              <h3>Copy the link</h3>
              <p>Copy the link of your Instagram Reel or video.</p>
            </div>

            <div className="step-card">
              <div className="step-number">02</div>
              <Download size={27} />
              <h3>Choose format</h3>
              <p>Select MP4 video or MP3 audio format.</p>
            </div>

            <div className="step-card">
              <div className="step-number">03</div>
              <Video size={27} />
              <h3>Save your media</h3>
              <p>Download authorized media directly to your device.</p>
            </div>
          </div>
        </section>

        <section className="faq-section" id="faq">
          <div className="section-heading">
            <span className="eyebrow">FAQ</span>
            <h2>Frequently asked questions</h2>
          </div>

          <div className="faq-list">
            <details>
              <summary>Is InstaSave free to use?<ChevronDown size={19} /></summary>
              <p>Yes. Our goal is to provide a free media processing service.</p>
            </details>

            <details>
              <summary>Can I download MP3 audio?<ChevronDown size={19} /></summary>
              <p>MP3 conversion is coming soon.</p>
            </details>

            <details>
              <summary>Do I need an Instagram account?<ChevronDown size={19} /></summary>
              <p>No Instagram login credentials are required.</p>
            </details>

            <details>
              <summary>Can I download private account videos?<ChevronDown size={19} /></summary>
              <p>No. We do not bypass privacy restrictions or access controls.</p>
            </details>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a href="#" className="brand">
          <span className="brand-icon"><Download size={21} /></span>
          <span>Insta<span className="purple">Save</span></span>
        </a>
        <p>© 2026 InstaSave. Built with care.</p>
        <p className="disclaimer">
          InstaSave is an independent project and is not affiliated with Instagram or Meta.
        </p>
      </footer>
    </div>
  );
}

export default App;

import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate } from "react-router-dom";
import { logEvent } from "./logger"; // ✅ Import your logger

export interface ShortLink {
  url: string;
  shortcode: string;
  createdAt: string;
  expiresAt: string;
  clicks: { timestamp: string; ip?: string }[];
}

function isExpired(link: ShortLink): boolean {
  return new Date(link.expiresAt) < new Date();
}

function loadLinks(): ShortLink[] {
  return JSON.parse(localStorage.getItem("afford_links_v1") || "[]");
}

function saveLinks(links: ShortLink[]) {
  localStorage.setItem("afford_links_v1", JSON.stringify(links));
}

// ==================== Home Page ====================
const Home: React.FC = () => {
  const [url, setUrl] = useState("");
  const [shortcode, setShortcode] = useState("");
  const [links, setLinks] = useState<ShortLink[]>(loadLinks());

  const createShortLink = async () => {
    if (!url.trim()) return;

    const code = Math.random().toString(36).substring(2, 8);
    const newLink: ShortLink = {
      url,
      shortcode: code,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(), // 7 days
      clicks: [],
    };

    const updatedLinks = [...links, newLink];
    setLinks(updatedLinks);
    saveLinks(updatedLinks);
    setShortcode(code);

    await logEvent("frontend", "info", "create", `Created short link ${code}`);
  };

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Afford URL Shortener</h1>
      <input
        className="border p-2 rounded w-80"
        placeholder="Enter your URL..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <button
        className="bg-blue-600 text-white px-4 py-2 rounded"
        onClick={createShortLink}
      >
        Shorten
      </button>

      {shortcode && (
        <p className="mt-4">
          Short link:{" "}
          <a
            className="text-blue-600 underline"
            href={`/${shortcode}`}
            target="_blank"
            rel="noreferrer"
          >
            {window.location.origin}/{shortcode}
          </a>
        </p>
      )}

      <h2 className="text-lg font-semibold mt-6">Your Links</h2>
      <ul className="list-disc pl-6">
        {links.map((l) => (
          <li key={l.shortcode}>
            <span className="font-mono">{l.shortcode}</span> → {l.url}{" "}
            {isExpired(l) ? (
              <span className="text-red-500">(expired)</span>
            ) : (
              <span className="text-green-600">(active)</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

const Redirect: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [msg, setMsg] = useState("Redirecting...");

  useEffect(() => {
    const links = loadLinks();
    const item = links.find((l) => l.shortcode === code);

    if (!item) {
      setMsg("Link not found.");
      logEvent("frontend", "error", "lookup", `Invalid code: ${code}`);
      setTimeout(() => navigate("/"), 2000);
      return;
    }

    if (isExpired(item)) {
      setMsg("This short link has expired.");
      logEvent("frontend", "info", "expired", `Expired code: ${code}`);
      setTimeout(() => navigate("/"), 3000);
      return;
    }

    item.clicks.push({ timestamp: new Date().toISOString() });
    saveLinks(links);

    setMsg(`Redirecting to: ${item.url}`);
    logEvent("frontend", "info", "redirect", `Redirecting ${code} -> ${item.url}`);

    setTimeout(() => {
      window.location.href = item.url;
    }, 1000);
  }, [code, navigate]);

  return (
    <div className="p-6">
      <h1 className="text-xl">{msg}</h1>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/:code" element={<Redirect />} />
      </Routes>
    </Router>
  );
};

export default App;

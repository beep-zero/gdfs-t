const WORKER_URL = "https://telemetry-ingest.<your-subdomain>.workers.dev";

async function canvasHash() {
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = 50;
  const ctx = c.getContext("2d");
  ctx.textBaseline = "top";
  ctx.font = "14px Arial";
  ctx.fillText("telemetry-check", 2, 2);
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(c.toDataURL())
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

function collectSignals() {
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    languages: navigator.languages,
    platform: navigator.platform,
    hardwareConcurrency: navigator.hardwareConcurrency || null,
    viewport: {
      w: window.innerWidth,
      h: window.innerHeight,
      dpr: window.devicePixelRatio,
    },
    screen: {
      w: screen.width,
      h: screen.height,
      colorDepth: screen.colorDepth,
    },
    canvas_sha256_16: null,
  };
}

async function runSnapshot() {
  const out = document.getElementById("out");
  out.textContent = "Collecting...";

  const signals = collectSignals();
  signals.canvas_sha256_16 = await canvasHash();

  try {
    const res = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(signals),
    });
    const data = await res.json();
    out.textContent = JSON.stringify({ client: signals, server_echo: data }, null, 2);
  } catch (err) {
    out.textContent = `Error: ${err.message}`;
  }
}

// Run automatically on page load
window.addEventListener("DOMContentLoaded", runSnapshot);

// Optional: keep the button to re-run manually
document.getElementById("run")?.addEventListener("click", runSnapshot);

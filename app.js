const WORKER_URL = "https://summer-wind-ef59.anannaytanamay.workers.dev/";

async function canvasHash() {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 50;
  const ctx = canvas.getContext("2d");

  if (!ctx) return null;

  ctx.textBaseline = "top";
  ctx.font = "14px Arial";
  ctx.fillText("telemetry-check", 2, 2);

  const dataUrl = canvas.toDataURL();
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(dataUrl)
  );

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

function collectSignals() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null;

  return {
    timezone: tz,
    languages: navigator.languages || [],
    platform: navigator.platform || null,
    userAgentData: navigator.userAgentData
      ? {
          brands: navigator.userAgentData.brands,
          mobile: navigator.userAgentData.mobile,
          platform: navigator.userAgentData.platform,
        }
      : null,
    hardwareConcurrency: navigator.hardwareConcurrency || null,
    deviceMemory: navigator.deviceMemory || null,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    viewport: {
      w: window.innerWidth,
      h: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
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
  if (out) out.textContent = "Collecting telemetry...";

  const signals = collectSignals();
  signals.canvas_sha256_16 = await canvasHash();

  try {
    const res = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(signals),
    });

    const rawText = await res.text();
    const contentType = res.headers.get("content-type") || "";

    if (!res.ok) {
      throw new Error(
        `HTTP ${res.status} (${contentType || "unknown"}): ${rawText.slice(0, 300)}`
      );
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(
        `Non-JSON response (${contentType || "unknown"}): ${rawText.slice(0, 300)}`
      );
    }

    if (out) {
      out.textContent = JSON.stringify(
        {
          client: signals,
          server_echo: data,
        },
        null,
        2
      );
    }
  } catch (err) {
    if (out) {
      out.textContent = `Error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
}

window.addEventListener("DOMContentLoaded", runSnapshot);
document.getElementById("run")?.addEventListener("click", runSnapshot);

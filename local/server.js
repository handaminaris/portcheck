const express = require("express");
const net = require("net");
const dns = require("dns").promises;
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Resolve hostname to IP
async function resolveHost(host) {
  // Check if already an IP address
  if (net.isIP(host)) {
    return host;
  }
  try {
    const addresses = await dns.resolve4(host);
    return addresses[0];
  } catch {
    throw new Error(`Cannot resolve hostname: ${host}`);
  }
}

// Scan a single port with TCP connect
function scanPort(host, port, timeout = 3000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let status = "closed";

    socket.setTimeout(timeout);

    socket.on("connect", () => {
      status = "open";
      socket.destroy();
    });

    socket.on("timeout", () => {
      status = "timeout";
      socket.destroy();
    });

    socket.on("error", () => {
      status = "closed";
    });

    socket.on("close", () => {
      resolve({ port, status });
    });

    socket.connect(port, host);
  });
}

// Rate limiting: simple in-memory store
const requestCounts = new Map();
const RATE_LIMIT_WINDOW = 60_000; // 1 minute
const RATE_LIMIT_MAX = 15; // max requests per window

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  if (!requestCounts.has(ip)) {
    requestCounts.set(ip, []);
  }

  const timestamps = requestCounts.get(ip).filter((t) => now - t < RATE_LIMIT_WINDOW);
  timestamps.push(now);
  requestCounts.set(ip, timestamps);

  if (timestamps.length > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: "Too many requests. Please wait a moment." });
  }

  next();
}

// Clean up rate limit store periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of requestCounts.entries()) {
    const valid = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW);
    if (valid.length === 0) {
      requestCounts.delete(ip);
    } else {
      requestCounts.set(ip, valid);
    }
  }
}, 60_000);

// Validation
function validatePorts(ports) {
  if (!Array.isArray(ports) || ports.length === 0) {
    return { valid: false, error: "No ports specified" };
  }
  if (ports.length > 100) {
    return { valid: false, error: "Maximum 100 ports per scan" };
  }
  for (const p of ports) {
    const num = Number(p);
    if (!Number.isInteger(num) || num < 1 || num > 65535) {
      return { valid: false, error: `Invalid port number: ${p}` };
    }
  }
  return { valid: true };
}

function validateHost(host) {
  if (!host || typeof host !== "string") {
    return false;
  }
  // Basic validation: alphanumeric, dots, hyphens, colons (IPv6)
  const hostPattern = /^[a-zA-Z0-9.\-:]+$/;
  return hostPattern.test(host) && host.length <= 255;
}

// API endpoint
app.post("/api/scan", rateLimit, async (req, res) => {
  try {
    const { host, ports } = req.body;

    if (!validateHost(host)) {
      return res.status(400).json({ error: "Invalid host address" });
    }

    const portValidation = validatePorts(ports);
    if (!portValidation.valid) {
      return res.status(400).json({ error: portValidation.error });
    }

    const ip = await resolveHost(host);

    // Scan ports in parallel with concurrency limit
    const CONCURRENCY = 10;
    const results = [];
    const portList = ports.map(Number);

    for (let i = 0; i < portList.length; i += CONCURRENCY) {
      const batch = portList.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.all(
        batch.map((port) => scanPort(ip, port, 3000))
      );
      results.push(...batchResults);
    }

    res.json({
      host,
      ip,
      results,
      scannedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(400).json({ error: err.message || "Scan failed" });
  }
});

// Fallback to index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Port Checker running on http://localhost:${PORT}`);
});

// Port presets
const PORT_PRESETS = {
  server: [
    { port: 21, name: "FTP" },
    { port: 22, name: "SSH" },
    { port: 23, name: "Telnet" },
    { port: 25, name: "SMTP" },
    { port: 53, name: "DNS" },
    { port: 80, name: "HTTP" },
    { port: 110, name: "POP3" },
    { port: 143, name: "IMAP" },
    { port: 443, name: "HTTPS" },
    { port: 465, name: "SMTPS" },
    { port: 587, name: "SMTP Submission" },
    { port: 993, name: "IMAPS" },
    { port: 995, name: "POP3S" },
    { port: 3306, name: "MySQL" },
    { port: 5432, name: "PostgreSQL" },
    { port: 8080, name: "HTTP Alt" },
    { port: 8443, name: "HTTPS Alt" },
  ],
  game: [
    { port: 25565, name: "Minecraft" },
    { port: 19132, name: "Minecraft BE" },
    { port: 27015, name: "Steam/CS" },
    { port: 27016, name: "Steam/CS Alt" },
    { port: 3724, name: "World of Warcraft" },
    { port: 6112, name: "Battle.net" },
    { port: 7777, name: "Terraria" },
    { port: 7778, name: "Unreal Engine" },
    { port: 2302, name: "Arma/DayZ" },
    { port: 5056, name: "League of Legends" },
    { port: 9987, name: "TeamSpeak" },
    { port: 64738, name: "Mumble" },
  ],
  application: [
    { port: 1433, name: "MSSQL" },
    { port: 3306, name: "MySQL" },
    { port: 3389, name: "RDP" },
    { port: 5432, name: "PostgreSQL" },
    { port: 5900, name: "VNC" },
    { port: 6379, name: "Redis" },
    { port: 8080, name: "HTTP Proxy" },
    { port: 8443, name: "HTTPS Alt" },
    { port: 9090, name: "Prometheus" },
    { port: 9200, name: "Elasticsearch" },
    { port: 27017, name: "MongoDB" },
    { port: 11211, name: "Memcached" },
    { port: 5672, name: "RabbitMQ" },
    { port: 15672, name: "RabbitMQ Mgmt" },
  ],
  p2p: [
    { port: 6881, name: "BitTorrent" },
    { port: 6882, name: "BitTorrent" },
    { port: 6883, name: "BitTorrent" },
    { port: 6884, name: "BitTorrent" },
    { port: 6885, name: "BitTorrent" },
    { port: 6886, name: "BitTorrent" },
    { port: 6887, name: "BitTorrent" },
    { port: 6888, name: "BitTorrent" },
    { port: 6889, name: "BitTorrent" },
    { port: 51413, name: "Transmission" },
    { port: 6346, name: "Gnutella" },
    { port: 4662, name: "eDonkey" },
  ],
  common: [
    { port: 20, name: "FTP Data" },
    { port: 21, name: "FTP" },
    { port: 22, name: "SSH" },
    { port: 23, name: "Telnet" },
    { port: 25, name: "SMTP" },
    { port: 53, name: "DNS" },
    { port: 67, name: "DHCP" },
    { port: 68, name: "DHCP" },
    { port: 80, name: "HTTP" },
    { port: 110, name: "POP3" },
    { port: 123, name: "NTP" },
    { port: 143, name: "IMAP" },
    { port: 161, name: "SNMP" },
    { port: 194, name: "IRC" },
    { port: 443, name: "HTTPS" },
    { port: 465, name: "SMTPS" },
    { port: 514, name: "Syslog" },
    { port: 587, name: "SMTP Sub" },
    { port: 993, name: "IMAPS" },
    { port: 995, name: "POP3S" },
    { port: 1080, name: "SOCKS" },
    { port: 1433, name: "MSSQL" },
    { port: 1434, name: "MSSQL Browser" },
    { port: 3306, name: "MySQL" },
    { port: 3389, name: "RDP" },
    { port: 5432, name: "PostgreSQL" },
    { port: 5900, name: "VNC" },
    { port: 6379, name: "Redis" },
    { port: 8080, name: "HTTP Alt" },
    { port: 8443, name: "HTTPS Alt" },
    { port: 27017, name: "MongoDB" },
  ],
};

// Known port-to-service mapping
const PORT_SERVICES = {};
for (const presets of Object.values(PORT_PRESETS)) {
  for (const { port, name } of presets) {
    if (!PORT_SERVICES[port]) {
      PORT_SERVICES[port] = name;
    }
  }
}

// DOM elements
const hostInput = document.getElementById("hostInput");
const customPortsInput = document.getElementById("customPortsInput");
const customPortsGroup = document.getElementById("customPortsGroup");
const presetPortsDisplay = document.getElementById("presetPortsDisplay");
const portTags = document.getElementById("portTags");
const scanBtn = document.getElementById("scanBtn");
const loading = document.getElementById("loading");
const errorMsg = document.getElementById("errorMsg");
const resultsCard = document.getElementById("resultsCard");
const resultsMeta = document.getElementById("resultsMeta");
const resultsSummary = document.getElementById("resultsSummary");
const resultsBody = document.getElementById("resultsBody");

let activeType = "custom";

// Port type selection
document.querySelectorAll(".port-type-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".port-type-btn").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-checked", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-checked", "true");

    activeType = btn.dataset.type;

    if (activeType === "custom") {
      customPortsGroup.hidden = false;
      presetPortsDisplay.hidden = true;
    } else {
      customPortsGroup.hidden = true;
      presetPortsDisplay.hidden = false;
      renderPortTags(PORT_PRESETS[activeType]);
    }
  });
});

function renderPortTags(ports) {
  portTags.innerHTML = ports
    .map(
      (p) =>
        `<span class="port-tag"><span class="port-name">${p.port}</span> ${p.name}</span>`
    )
    .join("");
}

// Get selected ports
function getSelectedPorts() {
  if (activeType === "custom") {
    const raw = customPortsInput.value.trim();
    if (!raw) return [];

    return raw
      .split(/[\s,]+/)
      .map((s) => parseInt(s, 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= 65535);
  }

  return PORT_PRESETS[activeType].map((p) => p.port);
}

// Scan
scanBtn.addEventListener("click", async () => {
  const host = hostInput.value.trim();
  if (!host) {
    showError("Masukkan domain atau IP address.");
    hostInput.focus();
    return;
  }

  const ports = getSelectedPorts();
  if (ports.length === 0) {
    showError("Masukkan setidaknya satu port number.");
    if (activeType === "custom") customPortsInput.focus();
    return;
  }

  if (ports.length > 100) {
    showError("Maksimal 100 port per scan.");
    return;
  }

  hideError();
  resultsCard.hidden = true;
  loading.hidden = false;
  scanBtn.disabled = true;

  try {
    const res = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host, ports }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Scan gagal");
    }

    renderResults(data);
  } catch (err) {
    showError(err.message || "Terjadi kesalahan. Coba lagi.");
  } finally {
    loading.hidden = true;
    scanBtn.disabled = false;
  }
});

// Enter key triggers scan
hostInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") scanBtn.click();
});
customPortsInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") scanBtn.click();
});

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.hidden = false;
}

function hideError() {
  errorMsg.hidden = true;
}

function renderResults(data) {
  // Meta
  const ipDisplay = data.host !== data.ip ? `${data.host} (${data.ip})` : data.ip;
  const time = new Date(data.scannedAt).toLocaleString("id-ID");
  resultsMeta.textContent = `${ipDisplay} — ${time}`;

  // Summary
  const openCount = data.results.filter((r) => r.status === "open").length;
  const closedCount = data.results.filter((r) => r.status === "closed").length;
  const timeoutCount = data.results.filter((r) => r.status === "timeout").length;

  resultsSummary.innerHTML = `
    <div class="summary-item open">
      <span class="summary-count">${openCount}</span> Open
    </div>
    <div class="summary-item closed">
      <span class="summary-count">${closedCount}</span> Closed
    </div>
    <div class="summary-item timeout">
      <span class="summary-count">${timeoutCount}</span> Timeout
    </div>
  `;

  // Table
  resultsBody.innerHTML = data.results
    .map((r) => {
      const service = PORT_SERVICES[r.port] || "—";
      return `
        <tr>
          <td>${r.port}</td>
          <td>${service}</td>
          <td><span class="status-badge ${r.status}">${r.status}</span></td>
        </tr>
      `;
    })
    .join("");

  resultsCard.hidden = false;
  resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

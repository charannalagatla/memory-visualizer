// ── State ─────────────────────────────────────────────────────
let head  = buildInitialHeap();
let idRef = { val: 1 };
let log   = [];

// ── Log ───────────────────────────────────────────────────────
function pushLog(message, success) {
  const t = new Date();
  const time = `${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}:${String(t.getSeconds()).padStart(2,"0")}`;
  log.unshift({ message, success, time });
  if (log.length > 40) log.pop();
  renderLog();
}

// ── Render: Stats ─────────────────────────────────────────────
function renderStats() {
  const blocks  = listToArray(head);
  const used    = blocks.filter(b => b.status === "allocated").reduce((a, b) => a + b.size, 0);
  const free    = HEAP_SIZE - used;
  const usedPct = ((used / HEAP_SIZE) * 100).toFixed(1);

  document.getElementById("stat-total").textContent     = HEAP_SIZE;
  document.getElementById("stat-allocated").textContent = `${used}`;
  document.getElementById("stat-allocated-pct").textContent = `units · ${usedPct}%`;
  document.getElementById("stat-free").textContent      = free;
  document.getElementById("progress-bar").style.width   = `${usedPct}%`;
  document.getElementById("node-count").textContent     = blocks.length;

  renderBlocks(blocks);
}

// ── Render: Block Map ─────────────────────────────────────────
function renderBlocks(blocks) {
  const container = document.getElementById("block-map");
  container.innerHTML = "";

  blocks.forEach(block => {
    const isAllocated = block.status === "allocated";
    const color    = isAllocated ? getColor(block.processName) : "#e8e5de";
    const widthPct = Math.max((block.size / HEAP_SIZE) * 100, 0.5);
    const height   = Math.max(28, Math.min(52, block.size / 10));

    const div = document.createElement("div");
    div.className = "block-cell";
    div.title = isAllocated ? `${block.processName} · ${block.size} units` : `free · ${block.size} units`;
    div.style.cssText = `
      width: calc(${widthPct}% - 2px);
      min-width: 6px;
      height: ${height}px;
      background: ${color};
      border-radius: 2px;
      position: relative;
      transition: all 0.25s ease;
      overflow: hidden;
      display: inline-block;
    `;

    if (block.size >= 89) {
      div.innerHTML = `
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;
          align-items:center;justify-content:center;font-size:10px;
          font-family:'Courier New',monospace;line-height:1.5;
          color:${isAllocated ? "rgba(255,255,255,0.85)" : "#aaa"}">
          <div>${isAllocated ? block.processName : "free"}</div>
          <div style="opacity:0.7">${block.size}u</div>
        </div>`;
    } else if (block.size >= 21) {
      div.innerHTML = `
        <div style="position:absolute;inset:0;display:flex;align-items:center;
          justify-content:center;font-size:9px;font-family:'Courier New',monospace;
          color:${isAllocated ? "rgba(255,255,255,0.7)" : "#bbb"}">
          ${block.size}
        </div>`;
    }

    container.appendChild(div);
  });

  renderLegend();
}

// ── Render: Legend ────────────────────────────────────────────
function renderLegend() {
  const legend = document.getElementById("legend");
  if (Object.keys(colorMap).length === 0) {
    legend.style.display = "none";
    return;
  }
  legend.style.display = "flex";
  legend.innerHTML = `
    <div style="display:flex;align-items:center;gap:6px">
      <div style="width:10px;height:10px;background:#e8e5de;border-radius:2px"></div>
      <span style="font-size:11px;color:#888;font-family:'Courier New',monospace">free</span>
    </div>
    ${Object.entries(colorMap).map(([name, color]) => `
      <div style="display:flex;align-items:center;gap:6px">
        <div style="width:10px;height:10px;background:${color};border-radius:2px"></div>
        <span style="font-size:11px;color:#666;font-family:'Courier New',monospace">${name}</span>
      </div>
    `).join("")}
  `;
}

// ── Render: Log ───────────────────────────────────────────────
function renderLog() {
  const container = document.getElementById("log-entries");
  if (log.length === 0) {
    container.innerHTML = `<div style="font-size:12px;color:#ccc;font-family:'Courier New',monospace">— awaiting operations</div>`;
    return;
  }
  container.innerHTML = log.map(entry => `
    <div style="font-size:12px;font-family:'Courier New',monospace;padding:3px 0;
      border-bottom:1px solid #f0ede8;color:${entry.success ? "#2d6a4f" : "#c0392b"};
      display:flex;gap:10px;">
      <span style="color:#ccc;flex-shrink:0">${entry.time}</span>
      <span>${entry.message}</span>
    </div>
  `).join("");
}

// ── Actions ───────────────────────────────────────────────────
function handleAllocate() {
  const name = document.getElementById("input-process").value.trim();
  const size = parseInt(document.getElementById("input-size").value);
  if (!name) return pushLog("Process name is required.", false);
  if (!size || size <= 0 || size > HEAP_SIZE) return pushLog("Enter a valid size between 1 and 1024.", false);
  const result = allocate(head, name, size, idRef);
  if (result.success) getColor(name);
  pushLog(result.message, result.success);
  renderStats();
  if (result.success) {
    document.getElementById("input-process").value = "";
    document.getElementById("input-size").value = "";
  }
}

function handleFree() {
  const name = document.getElementById("input-free").value.trim();
  if (!name) return pushLog("Enter a process name to free.", false);
  const result = freeProcess(head, name);
  pushLog(result.message, result.success);
  renderStats();
  if (result.success) document.getElementById("input-free").value = "";
}

function handleReset() {
  resetHeap(head, idRef);
  log = [];
  renderStats();
  renderLog();
  pushLog("Heap reset — 1024 units free.", true);
}

// ── Keyboard Enter support ────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("input-process").addEventListener("keydown", e => e.key === "Enter" && handleAllocate());
  document.getElementById("input-size").addEventListener("keydown",    e => e.key === "Enter" && handleAllocate());
  document.getElementById("input-free").addEventListener("keydown",    e => e.key === "Enter" && handleFree());

  // Initial render
  renderStats();
  renderLog();
});

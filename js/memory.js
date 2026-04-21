// ── MemNode (linked list node) ──────────────────────────────
class MemNode {
  constructor(id, size, status = "free", processName = null) {
    this.id = id;
    this.size = size;
    this.status = status;
    this.processName = processName;
    this.next = null;
  }
}

// ── Helpers ─────────────────────────────────────────────────
function listToArray(head) {
  const arr = [];
  let cur = head;
  while (cur) {
    arr.push({ id: cur.id, size: cur.size, status: cur.status, processName: cur.processName });
    cur = cur.next;
  }
  return arr;
}

function buildInitialHeap() {
  return new MemNode(0, HEAP_SIZE, "free", null);
}

function smallestFib(size) {
  return FIB.find(f => f >= size) ?? null;
}

// ── Split ────────────────────────────────────────────────────
function splitNode(node, targetSize, idRef) {
  const fibIdx = FIB.indexOf(node.size);
  if (fibIdx <= 0) return;
  const leftSize  = FIB[fibIdx - 1];
  const rightSize = FIB[fibIdx - 2] ?? 1;
  const rightNode = new MemNode(idRef.val++, rightSize, "free", null);
  rightNode.next = node.next;
  node.size = leftSize;
  node.next = rightNode;
  if (node.size > targetSize) splitNode(node, targetSize, idRef);
}

// ── Allocate ─────────────────────────────────────────────────
function allocate(head, processName, requestedSize, idRef) {
  const targetFib = smallestFib(requestedSize);
  if (!targetFib) return { success: false, message: `No Fibonacci block fits size ${requestedSize}.` };

  let bestNode = null, cur = head;
  while (cur) {
    if (cur.status === "free" && cur.size >= targetFib)
      if (!bestNode || cur.size < bestNode.size) bestNode = cur;
    cur = cur.next;
  }

  if (!bestNode) return { success: false, message: `Not enough memory for "${processName}" (size ${requestedSize}).` };

  while (bestNode.size > targetFib) splitNode(bestNode, targetFib, idRef);
  bestNode.status = "allocated";
  bestNode.processName = processName;
  return { success: true, message: `"${processName}" allocated ${targetFib} units (requested ${requestedSize}).` };
}

// ── Merge free buddies ───────────────────────────────────────
function mergeFree(head) {
  let merged = true;
  while (merged) {
    merged = false;
    let cur = head;
    while (cur && cur.next) {
      if (cur.status === "free" && cur.next.status === "free") {
        const combined = cur.size + cur.next.size;
        if (FIB.includes(combined)) {
          cur.size = combined;
          cur.next = cur.next.next;
          merged = true;
        }
      }
      cur = cur.next;
    }
  }
}

// ── Free ─────────────────────────────────────────────────────
function freeProcess(head, processName) {
  let cur = head, found = false;
  while (cur) {
    if (cur.processName === processName && cur.status === "allocated") {
      cur.status = "free";
      cur.processName = null;
      found = true;
    }
    cur = cur.next;
  }
  if (!found) return { success: false, message: `Process "${processName}" not found.` };
  mergeFree(head);
  return { success: true, message: `"${processName}" freed. Buddy blocks merged.` };
}

// ── Color ─────────────────────────────────────────────────────
const colorMap = {};
function getColor(name) {
  if (!colorMap[name]) colorMap[name] = PALETTE[Object.keys(colorMap).length % PALETTE.length];
  return colorMap[name];
}

// ── Reset ─────────────────────────────────────────────────────
function resetHeap(head, idRef) {
  head.id = 0; head.size = HEAP_SIZE; head.status = "free"; head.processName = null; head.next = null;
  idRef.val = 1;
  Object.keys(colorMap).forEach(k => delete colorMap[k]);
}

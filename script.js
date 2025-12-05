const knowledgeData = {
//Unfortunately, hard coded out all the nodes instead of creating a function 
  nodes: [
    {
      id: "shadow",
      label: "shadow",
      x: 50,
      y: 50,
      goal: "how to shade?",
      branch: "shadow",
    },
    {
      id: "form",
      label: "form",
      x: 50,
      y: 250,
      goal: "finding form",
      branch: "form",
    },
    {
      id: "sketching",
      label: "SKETCHING",
      x: 200,
      y: 140,
      goal: "intro sketching",
      branch: "sketching",
    },
    {
      id: "observation",
      label: "observation",
      x: 250,
      y: -50,
      goal: "how to observationally draw?",
      branch: "observation",
    },
    {
      id: "still-life",
      label: "still life",
      x: 280,
      y: 330,
      goal: "draw my first apple",
      branch: "still-life",
    },
    {
      id: "painting",
      label: "PAINTING",
      x: 580,
      y: 90,
      goal: "learn painting fundamentals",
      branch: "painting",
    },
    {
      id: "color-theory",
      label: "color theory",
      x: 650,
      y: 200,
      goal: "understand color mixing",
      branch: "color-theory",
    },
    {
      id: "composition",
      label: "composition",
      x: 420,
      y: 0,
      goal: "learn how to draw things relative to others",
      branch: "composition",
    },
    {
      id: "digital-painting",
      label: "digital painting",
      x: 900,
      y: 100,
      goal: "create first digital art",
      branch: "digital",
    },

    {
      id: "underpainting",
      label: "underpainting",
      x: 800,
      y: 300,
      goal: "what is underpainting?",
      branch: "color-theory",
    },
    {
      id: "branding",
      label: "branding",
      x: 1000,
      y: 300,
      goal: "branding and complementary colors",
      branch: "color-theory",
    },
  ],
  connections: [
    //sketching
    { from: "shadow", to: "sketching" },
    { from: "form", to: "sketching" },
    { from: "sketching", to: "observation" },
    { from: "composition", to: "sketching" },
    { from: "still-life", to: "sketching" },
    { from: "painting", to: "color-theory" },
    { from: "painting", to: "composition" },

    //painting
    { from: "painting", to: "digital-painting" },
    { from: "underpainting", to: "color-theory" },
    { from: "branding", to: "color-theory" },
  ],
};

let showConnections = true;
let completedNodes = {};
let inProgressNodes = {};
let goals = [];

let panX = 0;
let panY = 0;
let scale = 1;
let isDragging = false;
let startX = 0;
let startY = 0;

function init() {
  const saved = localStorage.getItem("knowledgeMapState");
  if (saved) {
    const state = JSON.parse(saved);
    // Filter saved state so it only includes nodes that still exist in knowledgeData
    const existingIds = new Set(knowledgeData.nodes.map((n) => n.id));
    completedNodes = Object.fromEntries(
      Object.entries(state.completed || {}).filter(([k]) => existingIds.has(k))
    );
    inProgressNodes = Object.fromEntries(
      Object.entries(state.inProgress || {}).filter(([k]) => existingIds.has(k))
    );
    goals = (state.goals || []).filter((g) => existingIds.has(g.id));
  } else {
    goals = knowledgeData.nodes
      .filter((node) => node.goal)
      .map((node) => ({
        id: node.id,
        text: node.goal,
        completed: false,
        branch: node.branch,
      }));
  }

  // Ensure every node that has a `goal` property has a corresponding goals entry
  // and that existing goals stay synchronized with any edits to nodes.
  // This updates goal text/branch/completed for existing entries and adds
  // missing ones. Orphaned saved goals were already filtered above.
  knowledgeData.nodes.forEach((node) => {
    if (!node.goal) return; // skip nodes without goals

    const existing = goals.find((g) => g.id === node.id);
    if (existing) {
      // update text and branch in case the node was edited
      existing.text = node.goal;
      existing.branch = node.branch;
      // keep completion state in sync with completedNodes
      existing.completed = !!completedNodes[node.id];
    } else {
      // add missing goal entry
      goals.push({
        id: node.id,
        text: node.goal,
        completed: !!completedNodes[node.id],
        branch: node.branch,
      });
    }
  });

  renderMap();
  renderGoals();
  updateProgress();
  setupPanAndZoom();
}

function renderMap() {
  const canvas = document.getElementById("mapCanvas");
  canvas.innerHTML = "";

  if (showConnections) {
    knowledgeData.connections.forEach((conn) => {
      const fromNode = knowledgeData.nodes.find((n) => n.id === conn.from);
      const toNode = knowledgeData.nodes.find((n) => n.id === conn.to);
      drawConnection(canvas, fromNode, toNode);
    });
  }

  knowledgeData.nodes.forEach((node) => {
    const nodeEl = document.createElement("div");
    nodeEl.className = "node";

    if (completedNodes[node.id]) {
      nodeEl.classList.add("completed");
    } else if (inProgressNodes[node.id]) {
      nodeEl.classList.add("in-progress");
    }

    nodeEl.textContent = node.label;
    nodeEl.style.left = node.x + "px";
    nodeEl.style.top = node.y + "px";

    nodeEl.onclick = (e) => {
      e.stopPropagation();
      // Pass the element so toggleNode can update DOM in-place
      toggleNode(node.id, nodeEl);
    };

    canvas.appendChild(nodeEl);
  });

  updateTransform();
}

function drawConnection(container, from, to) {
  const line = document.createElement("div");
  line.className = "connection";

  const dx = to.x - from.x + 60;
  const dy = to.y - from.y + 25;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  line.style.width = length + "px";
  line.style.left = from.x + 60 + "px";
  line.style.top = from.y + 25 + "px";
  line.style.transform = `rotate(${angle}deg)`;

  container.appendChild(line);
}

function toggleNode(nodeId, nodeEl) {
  // If nodeEl is provided, update the element classes in-place to avoid
  // removing/re-creating DOM nodes (which causes a visual overlap/flicker).
  if (completedNodes[nodeId]) {
    // clear state
    delete completedNodes[nodeId];
    delete inProgressNodes[nodeId];
    if (nodeEl) {
      nodeEl.classList.remove("completed");
      nodeEl.classList.remove("in-progress");
    }
  } else if (inProgressNodes[nodeId]) {
    // move from in-progress -> completed
    completedNodes[nodeId] = true;
    delete inProgressNodes[nodeId];
    if (nodeEl) {
      nodeEl.classList.remove("in-progress");
      nodeEl.classList.add("completed");
    }
  } else {
    // none -> in-progress
    inProgressNodes[nodeId] = true;
    if (nodeEl) {
      nodeEl.classList.add("in-progress");
    }
  }

  const node = knowledgeData.nodes.find((n) => n.id === nodeId);
  if (node && node.goal) {
    const goal = goals.find((g) => g.id === nodeId);
    if (goal) {
      goal.completed = completedNodes[nodeId] || false;
    }
  }

  saveState();

  // If updated in-place, avoid a full re-render (prevents flicker).
  if (nodeEl) {
    // only update side panels that depend on state
    renderGoals();
    updateProgress();
  } else {
    // fallback: re-render entire map
    renderMap();
    renderGoals();
    updateProgress();
  }
}

function renderGoals() {
  const list = document.getElementById("goalsList");
  list.innerHTML = "";

  goals.forEach((goal) => {
    const li = document.createElement("li");
    li.className = "goal-item";
    if (goal.completed) li.classList.add("completed");

    const tag = document.createElement("div");
    tag.className = "goal-tag";
    if (goal.completed) tag.classList.add("completed-tag");
    tag.textContent = goal.branch || "custom";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "goal-checkbox";
    checkbox.checked = goal.completed;
    checkbox.onchange = () => toggleGoal(goal.id);

    const text = document.createElement("span");
    text.className = "goal-text";
    text.textContent = goal.text;

    li.appendChild(tag);
    li.appendChild(checkbox);
    li.appendChild(text);
    list.appendChild(li);
  });
}

function toggleGoal(goalId) {
  const goal = goals.find((g) => g.id === goalId);
  if (goal) {
    goal.completed = !goal.completed;
    completedNodes[goalId] = goal.completed;
    if (!goal.completed) {
      delete completedNodes[goalId];
    }
  }

  saveState();
  renderMap();
  renderGoals();
  updateProgress();
}

function updateProgress() {
  const total = goals.length;
  const completed = goals.filter((g) => g.completed).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const circle = document.getElementById("progressCircle");
  const circumference = 596.9;
  const offset = circumference - (percent / 100) * circumference;

  circle.style.strokeDashoffset = offset;
  document.getElementById("progressPercent").textContent = percent + "%";
  // apply dynamic colors to inner fill and outer stroke based on thresholds
  applyProgressColors(percent);
}

// Helper to pick colors by threshold and apply them to the progress elements
function applyProgressColors(percent) {
  const progressInner = document.getElementById("progressInner");
  const progressCircle = document.getElementById("progressCircle");
  const percentEl = document.getElementById("progressPercent");

  // color stops for interpolation: red -> orange -> yellow -> green
  const stops = [
    { p: 0, color: "#D31C1C" },
    { p: 0.33, color: "#FF6B5A" },
    { p: 0.66, color: "#FFC542" },
    { p: 1, color: "#4A8A4A" },
  ];

  function hexToRgb(hex) {
    const clean = hex.replace(/^#/, "");
    const bigint = parseInt(clean, 16);
    if (clean.length === 6) {
      return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
    }
    // fallback for shorthand
    return [0, 0, 0];
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map((v) => {
          const s = Math.round(v).toString(16);
          return s.length === 1 ? "0" + s : s;
        })
        .join("")
    );
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1);
    const b = hexToRgb(c2);
    return rgbToHex(
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t),
      lerp(a[2], b[2], t)
    );
  }

  function getColorForFraction(f) {
    // f in [0,1]
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (f >= a.p && f <= b.p) {
        const localT = (f - a.p) / (b.p - a.p || 1);
        return lerpColor(a.color, b.color, localT);
      }
    }
    return stops[stops.length - 1].color;
  }

  const frac = Math.max(0, Math.min(1, percent / 100));
  const color = getColorForFraction(frac);

  if (progressInner) progressInner.style.fill = color;
  if (progressCircle) progressCircle.style.stroke = color;

  // keep percent text color handling in CSS so it always remains black
}

function addGoal() {
  const text = prompt("Enter new goal:");
  if (text) {
    const id = "custom_" + Date.now();
    goals.push({ id, text, completed: false, branch: "custom" });
    saveState();
    renderGoals();
    updateProgress();
  }
}

function setupPanAndZoom() {
  const mapContainer = document.getElementById("knowledgeMap");
  const canvas = document.getElementById("mapCanvas");

  mapContainer.addEventListener("mousedown", (e) => {
    if (e.target === mapContainer || e.target === canvas) {
      isDragging = true;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      mapContainer.classList.add("dragging");
    }
  });

  document.addEventListener("mousemove", (e) => {
    if (isDragging) {
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      updateTransform();
    }
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
    mapContainer.classList.remove("dragging");
  });

  mapContainer.addEventListener("wheel", (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.3, Math.min(2, scale * delta));

    const rect = mapContainer.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    panX = mouseX - (mouseX - panX) * (newScale / scale);
    panY = mouseY - (mouseY - panY) * (newScale / scale);

    scale = newScale;
    updateTransform();
  });
}

function updateTransform() {
  const canvas = document.getElementById("mapCanvas");
  canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
}

function zoomIn() {
  scale = Math.min(2, scale * 1.2);
  updateTransform();
}

function zoomOut() {
  scale = Math.max(0.3, scale / 1.2);
  updateTransform();
}

function resetView() {
  panX = 0;
  panY = 0;
  scale = 1;
  updateTransform();
}

function saveState() {
  localStorage.setItem(
    "knowledgeMapState",
    JSON.stringify({
      completed: completedNodes,
      inProgress: inProgressNodes,
      goals: goals,
    })
  );
}

init();

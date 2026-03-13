const tabs = document.querySelectorAll(".tab");
const panels = {
  lost: document.getElementById("panel-lost"),
  found: document.getElementById("panel-found"),
  search: document.getElementById("panel-search"),
};

const lostForm = document.getElementById("lostForm");
const foundForm = document.getElementById("foundForm");
const results = document.getElementById("results");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const categoryFilter = document.getElementById("categoryFilter");
const clearFilters = document.getElementById("clearFilters");

const contactModal = document.getElementById("contactModal");
const contactName = document.getElementById("contactName");
const contactDetail = document.getElementById("contactDetail");
const closeModal = document.getElementById("closeModal");

const lostCount = document.getElementById("lostCount");
const foundCount = document.getElementById("foundCount");
const matchCount = document.getElementById("matchCount");

const today = new Date().toISOString().split("T")[0];
[lostForm, foundForm].forEach((form) => {
  form.date.value = today;
});

const apiFetch = async (url, options) => {
  const response = await fetch(url, options);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message = payload.error || "Request failed";
    throw new Error(message);
  }
  return response.json();
};

const computeMatchScore = (item, items) => {
  const otherItems = items.filter((other) => other.status !== item.status);
  let best = 0;
  otherItems.forEach((other) => {
    let score = 0;
    if (item.category === other.category) score += 1;
    if (item.location && other.location && item.location === other.location) score += 1;
    const keywords = `${item.title} ${item.details}`.toLowerCase();
    const otherKeywords = `${other.title} ${other.details}`.toLowerCase();
    if (keywords.split(" ").some((word) => otherKeywords.includes(word) && word.length > 3)) {
      score += 1;
    }
    if (score > best) best = score;
  });
  return best;
};

const updateCounts = (items) => {
  const lost = items.filter((item) => item.status === "lost").length;
  const found = items.filter((item) => item.status === "found").length;
  const matches = items.filter((item) => computeMatchScore(item, items) >= 2).length;
  lostCount.textContent = lost;
  foundCount.textContent = found;
  matchCount.textContent = matches;
};

const renderResults = (items) => {
  results.innerHTML = "";

  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card";
    empty.innerHTML = "<h4>No items found</h4><p class='meta'>Try adjusting the filters.</p>";
    results.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = `card ${item.status === "found" ? "found" : ""}`;

    card.innerHTML = `
      <span class="tag">${item.status}</span>
      <h4>${item.title}</h4>
      <div class="meta">${item.category} · ${item.location}</div>
      <div class="meta">${item.date}</div>
      <p class="meta">${item.details}</p>
    `;

    const button = document.createElement("button");
    button.className = "ghost";
    button.textContent = "Contact";
    button.addEventListener("click", () => {
      contactName.textContent = `${item.status === "lost" ? "Owner" : "Finder"} contact`;
      contactDetail.textContent = item.contact;
      contactModal.hidden = false;
    });

    card.appendChild(button);
    results.appendChild(card);
  });
};

const loadAllItems = async () => {
  const items = await apiFetch("/api/items");
  updateCounts(items);
  return items;
};

const refreshSearch = async () => {
  const query = searchInput.value.trim();
  const status = statusFilter.value;
  const category = categoryFilter.value;
  const params = new URLSearchParams({
    query,
    status,
    category,
  });
  const items = await apiFetch(`/api/items?${params.toString()}`);
  renderResults(items);
};

const addItem = async (form, status) => {
  const formData = new FormData(form);
  const payload = {
    status,
    title: formData.get("title").trim(),
    category: formData.get("category"),
    location: formData.get("location").trim(),
    date: formData.get("date"),
    details: formData.get("details").trim(),
    contact: formData.get("contact").trim(),
  };

  await apiFetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  form.reset();
  form.date.value = today;
  await loadAllItems();
  await refreshSearch();
  switchTab("search");
};

const switchTab = (tabName) => {
  tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === tabName);
  });
  Object.entries(panels).forEach(([key, panel]) => {
    panel.hidden = key !== tabName;
  });
};

lostForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addItem(lostForm, "lost").catch((err) => alert(err.message));
});

foundForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addItem(foundForm, "found").catch((err) => alert(err.message));
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

[searchInput, statusFilter, categoryFilter].forEach((input) => {
  input.addEventListener("input", () => refreshSearch().catch(() => {}));
});

clearFilters.addEventListener("click", () => {
  searchInput.value = "";
  statusFilter.value = "all";
  categoryFilter.value = "all";
  refreshSearch().catch(() => {});
});

closeModal.addEventListener("click", () => {
  contactModal.hidden = true;
});

contactModal.addEventListener("click", (event) => {
  if (event.target === contactModal) {
    contactModal.hidden = true;
  }
});

const init = async () => {
  try {
    await loadAllItems();
    await refreshSearch();
  } catch {
    alert("Backend not running. Start the server and refresh.");
  }
};

init();

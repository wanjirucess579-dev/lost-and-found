const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 3000;
const dataFile = path.join(__dirname, "data", "items.json");
const frontendDir = path.join(__dirname, "..", "Frontend");

const readItems = () => {
  try {
    const raw = fs.readFileSync(dataFile, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

const writeItems = (items) => {
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2));
};

const send = (res, status, data, type = "application/json") => {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  if (type === "application/json") {
    res.end(JSON.stringify(data));
  } else {
    res.end(data);
  }
};

const serveStatic = (req, res) => {
  const pathname = new URL(req.url, `http://${req.headers.host}`).pathname;
  let filePath = pathname === "/" ? "index.html" : pathname.slice(1);
  filePath = path.normalize(filePath).replace(/^\.\.(\/|\\)/, "");
  const fullPath = path.join(frontendDir, filePath);

  if (!fullPath.startsWith(frontendDir)) {
    send(res, 403, "Forbidden", "text/plain");
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      send(res, 404, "Not found", "text/plain");
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const types = {
      ".html": "text/html",
      ".css": "text/css",
      ".js": "application/javascript",
    };
    send(res, 200, data, types[ext] || "application/octet-stream");
  });
};

const handleApi = (req, res) => {
  if (req.method === "OPTIONS") {
    send(res, 204, "", "text/plain");
    return;
  }

  if (req.method === "GET" && req.url.startsWith("/api/items")) {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const query = (url.searchParams.get("query") || "").toLowerCase();
    const status = url.searchParams.get("status") || "all";
    const category = url.searchParams.get("category") || "all";

    const items = readItems();
    const filtered = items.filter((item) => {
      const matchesQuery =
        !query ||
        `${item.title} ${item.details} ${item.location}`.toLowerCase().includes(query);
      const matchesStatus = status === "all" || item.status === status;
      const matchesCategory = category === "all" || item.category === category;
      return matchesQuery && matchesStatus && matchesCategory;
    });

    send(res, 200, filtered);
    return;
  }

  if (req.method === "POST" && req.url === "/api/items") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) req.socket.destroy();
    });
    req.on("end", () => {
      try {
        const payload = JSON.parse(body || "{}");
        const required = ["status", "title", "category", "location", "date", "details", "contact"];
        const missing = required.filter((key) => !payload[key]);
        if (missing.length) {
          send(res, 400, { error: "Missing fields", missing });
          return;
        }

        const items = readItems();
        const item = {
          id: randomUUID(),
          status: payload.status,
          title: payload.title.trim(),
          category: payload.category,
          location: payload.location.trim(),
          date: payload.date,
          details: payload.details.trim(),
          contact: payload.contact.trim(),
          createdAt: new Date().toISOString(),
        };
        items.push(item);
        writeItems(items);
        send(res, 201, item);
      } catch {
        send(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  send(res, 404, { error: "Not found" });
};

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api")) {
    handleApi(req, res);
  } else {
    serveStatic(req, res);
  }
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

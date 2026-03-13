# Lost & Found System

A simple school lost-and-found web app. Students can post lost or found items, search listings, and contact the owner/finder.

## Features
- Post lost items
- Post found items
- Search and filter items
- Contact owner/finder

## Run Locally
From the project root:

```powershell
npm start
```

Open:
```
http://localhost:3000
```

If port 3000 is busy:

```powershell
$env:PORT=3001
npm start
```

## API
- `GET /api/items?query=&status=&category=`
- `POST /api/items`

Payload for `POST /api/items`:

```json
{
  "status": "lost",
  "title": "Blue backpack",
  "category": "Backpack",
  "location": "Library",
  "date": "2026-03-13",
  "details": "Navy blue with white stripes",
  "contact": "student@example.com"
}
```

## Data Storage
Currently uses a local JSON file at `Backend/data/items.json`.

## GitHub Pages
This repo includes a workflow that deploys the `Frontend/` folder to GitHub Pages on every push to `main`.
Enable Pages in the repo settings if needed.

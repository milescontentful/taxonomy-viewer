# Contentful Taxonomy Map Viewer

An interactive force-directed graph visualization of your Contentful organization's taxonomy —
concept schemes, concepts, and entries tagged with them — all within a Contentful App.

## Features

- **Interactive Graph**: Force-directed layout showing schemes, concepts, and tagged entries
- **Space Scoping**: Toggle between full organization view and entries from the current space only
- **Legend Highlighting**: Click a scheme in the legend to isolate it in the graph
- **Detail Panel**: Click any node to see its metadata
- **Search & Filter**: Filter nodes by type or search by name
- **Zoom Controls**: Pan, zoom in/out, and auto-fit the graph

## Installation

This app is self-hosted — each organization installs their own copy. There are two ways to do
this.

### Option A: Upload via Contentful App Scripts (recommended)

1. **Clone and install dependencies**

   ```bash
   git clone https://github.com/milescontentful/taxonomy-viewer.git
   cd taxonomy-viewer
   npm install
   ```

2. **Create an app definition in your organization**

   ```bash
   npm run create-app-definition
   ```

   Follow the prompts. When asked for locations, select at minimum:
   - `App configuration screen`
   - `Page`
   - `Entry sidebar` (optional — shows tagged concepts per entry)
   - `Home` (optional)

3. **Build and upload the bundle**

   ```bash
   npm run build
   npm run upload
   ```

4. **Install the app into a space**

   In your Contentful web app, go to **Apps → Manage apps** and install the app you just
   created into the desired space.

5. **Configure the app**

   In the App Configuration screen, paste a **Content Delivery API token** for the space.
   Create one at **Settings → API keys** in your Contentful space.

### Option B: Self-host on your own infrastructure

After running `npm run build`, the `build/` folder contains the compiled bundle. Host it on any
static file host (Netlify, Vercel, Cloudflare Pages, S3, etc.) and point your Contentful app
definition to that URL instead of uploading via app scripts.

1. Build: `npm run build`
2. Deploy the `build/` folder to your host
3. Create an app definition at
   `https://app.contentful.com/account/organizations/YOUR_ORG_ID/apps/definitions`
   and set the **App URL** to your hosted URL.
4. Install and configure as in steps 4–5 above.

## Development

```bash
# Start local dev server
npm start

# Run tests
npm test

# Build for production
npm run build
```

## Configuration

The only required configuration is a **Content Delivery API (CDA) token** for your space.

| Field | Purpose |
|-------|---------|
| Content Delivery API Token | Fetches published concept schemes, concepts, and tagged entries |

Taxonomy (concept schemes and concepts) lives at the organization level in Contentful and is
read via the CMA included with the App SDK. The CDA token is used to fetch space-level entries
and their taxonomy metadata.

## How It Works

The graph fetches:

- **Concept schemes** — via CMA (organization-scoped, available automatically)
- **Concepts** — via CMA (organization-scoped)
- **Tagged entries** — via CDA (space-scoped, requires the CDA token)

Node types and their appearance:

| Node type | Visual | Size |
|-----------|--------|------|
| Concept Scheme | Filled circle + label | Large |
| Concept | Filled circle (scheme color) | Medium |
| Entry | Gray circle | Small |

Link types:

| Link | Meaning |
|------|---------|
| Scheme → Concept | Membership |
| Concept → Concept | Broader/narrower hierarchy |
| Concept → Entry | Entry is tagged with this concept |

## Tech Stack

- React 18 + TypeScript
- Vite (build tool)
- Forma 36 (Contentful's design system)
- `react-force-graph-2d` (graph visualization)
- Contentful App SDK + CMA client
- Contentful JS SDK (CDA)

## License

MIT

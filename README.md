# Contentful Taxonomy Map Viewer

An interactive force-directed graph visualization of your Contentful organization's taxonomy, showing concept schemes, concepts, and tagged entries with their relationships.

![Taxonomy Map Viewer](https://via.placeholder.com/800x400.png?text=Taxonomy+Map+Viewer)

## Features

- **Interactive Graph Visualization**: Force-directed layout showing schemes, concepts, and entries
- **Space-Scoped Filtering**: Filter to show only taxonomy relevant to the current space
- **Legend Hover Highlighting**: Hover over schemes in the legend to highlight them in the graph
- **Detail Panel**: View metadata for any node (scheme, concept, or entry)
- **Search & Filter**: Filter by node type and search by name
- **Zoom Controls**: Pan, zoom, and auto-fit the graph

## Installation

### Option 1: Install via Deep Link (Recommended)

Install this app in your Contentful organization:

**[📦 Install Taxonomy Map Viewer](https://app.contentful.com/deeplink?link=apps&id=4Qgv2IMkEsykyQEf9fF01k)**

### Option 2: Host Your Own

1. **Clone this repository**
   ```bash
   git clone https://github.com/milescontentful/taxonomy-viewer.git
   cd taxonomy-viewer
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   pnpm install
   ```

3. **Build the app**
   ```bash
   npm run build
   ```

4. **Upload to Contentful**
   
   You'll need a Contentful app definition. Create one at:
   https://app.contentful.com/account/organizations/YOUR_ORG_ID/apps/definitions
   
   Then upload:
   ```bash
   npm run upload
   ```

### Option 3: Self-Host on Your Own Infrastructure

After building, the `build/` folder contains:
- `index.html` - Entry point
- `assets/index-[hash].js` - Compiled bundle

You can host these files on:

#### Netlify
1. Drag and drop the `build/` folder to [Netlify Drop](https://app.netlify.com/drop)
2. Update your Contentful app definition with the Netlify URL

#### Vercel
```bash
cd build
vercel
```

#### Cloudflare Pages
```bash
npx wrangler pages deploy build
```

#### GitHub Pages
```bash
# In your app definition settings, set the hosting URL to:
# https://[username].github.io/taxonomy-viewer
```

## Configuration

### Required: Content Delivery API Token

The app needs a Content Delivery API (CDA) token to fetch taxonomy data:

1. Go to **Settings → API keys** in your Contentful space
2. Create or copy a **Content Delivery API** token
3. In the app's Config screen, paste the token in the **"Content Delivery API Token"** field

## Development

```bash
# Start dev server
npm start

# Run tests
npm test

# Build for production
npm run build
```

## How It Works

The app fetches:
- **Taxonomy (Concept Schemes & Concepts)** via the Content Delivery API (CDA)
- **Entries** via the Content Management API (CMA) with metadata

It then builds a force-directed graph using `react-force-graph-2d` where:
- **Schemes** are large hub nodes (colored)
- **Concepts** orbit their schemes (colored by scheme)
- **Entries** are small gray nodes connected to their tagged concepts
- **Links** show scheme→concept (membership), concept→concept (hierarchy), and concept→entry (tagging) relationships

### Space-Scoped Filtering

When enabled, the filter shows only:
- Concepts that have tagged entries in the current space
- Schemes that contain those concepts
- All entries (since they're already space-scoped)

This is useful for organizations with multiple spaces to focus on relevant taxonomy.

## Tech Stack

- React 18
- TypeScript
- Vite (build tool)
- react-force-graph-2d (graph visualization)
- Forma 36 (Contentful's design system)
- Contentful App SDK
- Contentful JS SDK (CDA/CMA)

## License

MIT

## Support

For issues or questions, please open an issue on [GitHub](https://github.com/milescontentful/taxonomy-viewer/issues).

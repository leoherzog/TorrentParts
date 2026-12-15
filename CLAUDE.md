# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TorrentParts is a client-side static web application that allows users to inspect and edit the metadata of BitTorrent files and Magnet URLs. The application is fully client-side with no server-side components - all processing happens in the browser.

**Key Features:**
- Parse and display metadata from Torrent files, Magnet URLs, or remote Torrent file URLs
- Edit title, comment, tracker URLs, and webseeds
- Convert between Torrent file and Magnet URL formats
- Fetch file metadata from peers using WebTorrent
- Add working trackers from newTrackon API
- Generate shareable URLs with embedded Magnet data

## Architecture

### File Structure
- `index.html` - Main application entry point with complete UI, SEO meta tags, and JSON-LD
- `404.html` - Not-found page. Its presence turns off Cloudflare Pages' SPA fallback, so unknown paths return 404 instead of a copy of `index.html`
- `robots.txt`, `sitemap.xml` - Crawler rules and the one-URL sitemap
- `src/parse.js` - Core application logic and torrent parsing (ES6 modules)
- `src/style.css` - Custom CSS with normalize.css and Tippy.js theming
- `sw.js` - Service worker for offline use. It sits at the site root so its scope covers `/`
- `manifest.webmanifest` - Web app manifest. Chromium needs the 192 px and 512 px icons to offer install
- `ext/` - External assets (fonts, sample torrent, FontAwesome subset)
- `img/` - Application icons and branding assets. `TorrentParts-Icon-Maskable.png` is the 512 px icon scaled to 87.5% on the background color, so the mark stays inside the maskable safe zone. `TorrentParts-Favicon.svg` is the tab icon and the only vector copy of the mark outside the PSDs, which embed it as a smart object (Font Awesome 5 Pro duotone `magnet`)

### Technology Stack
- **Vanilla JavaScript** with ES6 modules loaded via CDN
- **External Dependencies** (all loaded from CDN):
  - `parse-torrent@11` - Core torrent parsing functionality
  - `webtorrent@3` - P2P torrent client for fetching metadata
  - `buffer@6` - Node.js Buffer polyfill for browser
  - `clipboard@2` - Clipboard operations
  - `tippy.js@6` - Tooltips and UI hints
  - `notyf@3` - Toast notifications
  - `bytes@3` - Human-readable byte formatting
  - `mime-types@3` - File type detection
- **Font Awesome Pro 7** SVG+JS subset in `ext/fa.min.js`. It is `js/all.min.js` from the "Torrent Parts" Kit, which subsets By Icon, downloaded with `fa kit download --kit-token <token> --unzip --output <dir> web`. A new icon must be added to the Kit and the file downloaded again, or it will not render
- **Alata** custom font
- **Service Worker** and web app manifest for offline use and install

### Key Components

**Main Parse Logic (`src/parse.js`):**
- `parse()` - Main parsing function for local inputs
- `parseRemote()` - Fetches and parses remote torrent files
- `display()` - Updates UI with parsed torrent metadata
- `getFilesFromPeers()` - Uses WebTorrent to fetch file lists from peers
- `addCurrentTrackers()` - Fetches working trackers from newTrackon API

**UI Management:**
- Dynamic form generation for tracker and webseed URLs
- Real-time property editing with immediate Magnet URL updates
- Drag-and-drop file support
- Responsive design with mobile considerations

## Development Commands

This is a static web application with no build system or package manager. Development is done by:

1. **Local Development**: Serve files with any static web server
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Node.js (if http-server is installed)
   npx http-server -p 8000
   
   # PHP
   php -S localhost:8000
   ```

2. **Testing**: Open in browser and test with:
   - Sample torrent files in `ext/` directory
   - Example Magnet URLs (buttons in UI)
   - Drag-and-drop functionality
   - URL sharing functionality

3. **Deployment**: 
   - Upload all files to static hosting (currently uses Cloudflare Pages)
   - No cache version bump is needed for content changes. See Offline Support

## Offline Support

`sw.js` keeps two caches. `torrent-parts-shell-<VERSION>` holds the site's own files, listed in `SHELL`. `torrent-parts-cdn` holds every `cdn.jsdelivr.net` URL found in those files, plus the modules they import, found by following `import` statements.

- **Serving**: Both caches are served cache-first. A navigation to `/` ignores the query string. A navigation that fails on the network gets the cached 404 page.
- **Updating**: Every page load refetches the shell and the version-range CDN URLs in the background, and writes them only if every fetch succeeds. A deploy therefore reaches a returning visitor on the second load after it, with no version bump.
- **`VERSION`**: Bump it only when the cache layout changes. Activation deletes every cache except the two current ones.
- **New files**: A new same-origin file must be added to `SHELL` or it will not load offline. New jsDelivr imports are found automatically.
- **Install fails as a whole** if any `SHELL` path or any jsDelivr URL written in a shell file does not return 2xx. That includes URLs in comments.
- **Redirects**: Cloudflare Pages redirects `/index.html` to `/`, so `SHELL` lists `/`. `/404.html` also redirects, and the worker strips the redirect flag before caching it.
- **Other origins** are not handled by the worker: newTrackon, remote Torrent URLs, WebTorrent trackers, the GitHub button, and the analytics beacon need a connection.
- **Old scope**: `index.html` unregisters any worker whose scope is not `/` before registering `sw.js`. This removes a registration left at `/src/sw.js`, which the site does not serve.
- **Local testing**: Python's `http.server` does not reproduce the Pages redirects.

## Code Patterns

- **ES6 Modules**: All external dependencies loaded as ES modules from CDN
- **Event-Driven**: Heavy use of DOM event listeners for user interactions
- **Promise-Based**: Async/await pattern for torrent parsing and remote fetching
- **Client-Side Only**: No server communication except for external APIs (newTrackon, torrent fetching)
- **Progressive Enhancement**: Core functionality works without JavaScript for basic file display

## External API Dependencies

- **newTrackon API** (`https://newtrackon.com/api/stable`) - Fetches current working tracker URLs
- **WebTorrent DHT** - P2P network for fetching file metadata from Magnet URLs
- **CDN Dependencies** - All JavaScript libraries loaded from jsDelivr CDN

## Browser Compatibility

- Modern browsers with ES6 module support
- Service Worker support for offline functionality
- WebRTC support required for WebTorrent peer connections
- Clipboard API for copy functionality
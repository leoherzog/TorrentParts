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
- `src/sw.js` - Service worker for offline caching
- `ext/` - External assets (fonts, sample torrent, FontAwesome subset)
- `img/` - Application icons and branding assets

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
- **Service Worker** for offline functionality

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
   - **Important**: Update `CACHE_NAME` in `src/sw.js` when deploying changes to ensure users get fresh cached files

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
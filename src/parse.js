import { Buffer } from 'https://cdn.jsdelivr.net/npm/buffer@6/+esm';
import clipboard from 'https://cdn.jsdelivr.net/npm/clipboard@2/+esm';
import parseTorrent, { toMagnetURI, toTorrentFile, remote as parseTorrentRemote } from 'https://cdn.jsdelivr.net/npm/parse-torrent@11/+esm';
import bytes from 'https://cdn.jsdelivr.net/npm/bytes@3/+esm';
import mime from 'https://cdn.jsdelivr.net/npm/mime-types@3/+esm';
import WebTorrent from 'https://cdn.jsdelivr.net/npm/webtorrent@3/dist/webtorrent.min.js';
import tippy, { hideAll } from 'https://cdn.jsdelivr.net/npm/tippy.js@6/+esm';
import { Notyf } from 'https://cdn.jsdelivr.net/npm/notyf@3/+esm';

var examples = document.getElementById('examples');
var example1 = document.getElementById('example1');
var example2 = document.getElementById('example2');
var example3 = document.getElementById('example3');
var properties = document.getElementById('properties');
var originalSourceIcon = document.getElementById('originalSourceIcon');
var source;
var sourceTooltip = tippy(originalSourceIcon, { theme: 'torrent-parts', animation: 'shift-away-subtle' });
var name = document.getElementById('name');
var reset = document.getElementById('reset');
var created = document.getElementById('created');
var createdBy = document.getElementById('createdBy');
var comment = document.getElementById('comment');
var hash = document.getElementById('hash');
var addTrackers = document.getElementById('addTrackers');
var addTracker = document.getElementById('addTracker');
var removeTrackers = document.getElementById('removeTrackers');
var announce = document.getElementById('announce');
var urlList = document.getElementById('urlList');
var addWebseed = document.getElementById('addWebseed');
var removeWebseeds = document.getElementById('removeWebseeds');
var pieces = document.getElementById('pieces');
var files = document.getElementById('filesBody');
var getFiles = document.getElementById('getFiles');
var openURLWrapper = document.getElementById('openURLWrapper');
var openURL = document.getElementById('openURL');
var copyURL = document.getElementById('copyURL');
var copyMagnet = document.getElementById('copyMagnet');
var downloadTorrentWrapper = document.getElementById('downloadTorrentWrapper');
var downloadTorrent = document.getElementById('downloadTorrent');
var openURLTooltip = tippy(openURL, { theme: 'torrent-parts', animation: 'shift-away-subtle', content: 'Open this Magnet URL in your Torrent client' });
var copyURLTooltip = tippy(copyURL, { theme: 'torrent-parts', animation: 'shift-away-subtle', content: 'Copy torrent.parts link to clipboard' });
var copyMagnetTooltip = tippy(copyMagnet, { theme: 'torrent-parts', animation: 'shift-away-subtle', content: 'Copy Magnet link to clipboard' });
var downloadTorrentTooltip = tippy(downloadTorrentWrapper, { theme: 'torrent-parts', animation: 'shift-away-subtle', content: 'Download Torrent file' });
var parsed;
var client = new WebTorrent();
var notyf = new Notyf({
  duration: 8000,
  dismissible: true,
  ripple: false,
  position: {
    x: 'right',
    y: 'top',
  },
  types: [
    {
      type: 'success',
      background: '#46835C',
      icon: false,
    },
    {
      type: 'error',
      background: '#A60A0A',
      icon: false,
    },
  ],
});

function placeDownloadTooltips(e) {
  if (window.innerWidth > 1080) {
    openURLTooltip.setProps({ placement: 'right' });
    copyURLTooltip.setProps({ placement: 'right' });
    copyMagnetTooltip.setProps({ placement: 'right' });
    downloadTorrentTooltip.setProps({ placement: 'right' });
  } else {
    openURLTooltip.setProps({ placement: 'top' });
    copyURLTooltip.setProps({ placement: 'top' });
    copyMagnetTooltip.setProps({ placement: 'top' });
    downloadTorrentTooltip.setProps({ placement: 'top' });
  }
}

window.addEventListener('resize', placeDownloadTooltips);
placeDownloadTooltips();

document.addEventListener('DOMContentLoaded', start);

function start() {
  // form submission prevention
  document.getElementById('startForm').addEventListener('submit', function (event) {
    event.preventDefault();
  });

  // magnet input
  document.getElementById('magnet').addEventListener('keyup', function (event) {
    event.preventDefault();
    if (event.key === 'Enter') {
      source = 'magnet';
      originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-magnet"></span>';
      sourceTooltip.setContent('Currently loaded information sourced from Magnet URL');
      parse(this.value);
    }
  });

  // torrent select button
  document.getElementById('torrent').addEventListener('change', function (event) {
    event.preventDefault();
    event.target.files[0].arrayBuffer().then(function (arrayBuffer) {
      source = 'torrent-file';
      originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-file-lines"></span>';
      sourceTooltip.setContent('Currently loaded information sourced from Torrent file');
      parse(Buffer.from(arrayBuffer));
    });
  });

  // body drag-and-drop torrent file support
  document.addEventListener('dragover', function (event) {
    event.preventDefault();
  });

  document.addEventListener('drop', function (event) {
    event.preventDefault();
    if (event.dataTransfer.items.length === 0) return;
    if (event.dataTransfer.items[0].kind !== 'file') return;
    const file = event.dataTransfer.items[0].getAsFile();
    if (!file) return;
    file.arrayBuffer().then(function (arrayBuffer) {
      source = 'torrent-file';
      originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-file-lines"></span>';
      sourceTooltip.setContent('Currently loaded information sourced from Torrent file');
      parse(Buffer.from(arrayBuffer));
    });
  });

  // example buttons
  example1.addEventListener('click', function (event) {
    event.preventDefault();
    notyf.success('Parsing Ubuntu 26.04 Magnet URL');
    source = 'magnet';
    originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-magnet"></span>';
    sourceTooltip.setContent('Currently loaded information sourced from Magnet URL');
    parse('magnet:?xt=urn:btih:dafc8c076ca2f3ed376eeae7c76a0d6be2415c45&dn=ubuntu-26.04-desktop-amd64.iso&tr=https%3A%2F%2Ftorrent.ubuntu.com%2Fannounce&tr=https%3A%2F%2Fipv6.torrent.ubuntu.com%2Fannounce');
  });

  example2.addEventListener('click', async function (event) {
    event.preventDefault();
    notyf.success('Fetching and Parsing &ldquo;The WIRED CD&rdquo; Torrent File...');
    source = 'remote-torrent-file';
    originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-file-lines"></span>';
    sourceTooltip.setContent('Currently loaded information sourced from remotely fetched Torrent file');
    parseRemote('https://webtorrent.io/torrents/wired-cd.torrent');
  });

  example3.addEventListener('click', async function (event) {
    event.preventDefault();
    notyf.success('Parsing Jack Johnson Archive.org Torrent File');
    let response = await fetch('/ext/jj2008-06-14.mk4_archive.torrent');
    let arrayBuffer = await response.arrayBuffer();
    source = 'torrent-file';
    originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-file-lines"></span>';
    sourceTooltip.setContent('Currently loaded information sourced from Torrent file');
    parse(Buffer.from(arrayBuffer));
  });

  // share buttons
  let copyurl = new clipboard('#copyURL');
  copyurl.on('success', function (e) {
    notyf.success('Copied site URL to clipboard!');
    console.info(e);
  });
  copyurl.on('failure', function (e) {
    notyf.error('Problem copying to clipboard');
    console.warn(e);
  });

  let copymagnet = new clipboard('#copyMagnet');
  copymagnet.on('success', function (e) {
    notyf.success('Copied Magnet URL to clipboard!');
  });
  copymagnet.on('failure', function (e) {
    notyf.error('Problem copying to clipboard');
    console.warn(e);
  });

  // details field listeners
  name.addEventListener('input', propertyChange);
  name.addEventListener('change', propertyChange);
  name.addEventListener('reset', propertyChange);
  name.addEventListener('paste', propertyChange);
  reset.addEventListener('click', resetProperties);
  comment.addEventListener('input', propertyChange);
  comment.addEventListener('change', propertyChange);
  comment.addEventListener('reset', propertyChange);
  comment.addEventListener('paste', propertyChange);
  addTrackers.addEventListener('click', addCurrentTrackers);
  addTracker.addEventListener('click', addRow);
  removeTrackers.addEventListener('click', () => removeAllRows('announce'));
  addWebseed.addEventListener('click', addRow);
  removeWebseeds.addEventListener('click', () => removeAllRows('urlList'));
  getFiles.addEventListener('click', getFilesFromPeers);

  // Tippy links a tooltip to its button only while it shows, so screen readers get the text from a description that is always there.
  document.querySelectorAll('.info').forEach((info, i) => {
    const description = document.createElement('span');
    description.id = 'infoDescription' + i;
    description.hidden = true;
    description.textContent = info.dataset.tippyContent;
    info.after(description);
    info.setAttribute('aria-describedby', description.id);
  });
  tippy('[data-tippy-content]', { theme: 'torrent-parts', animation: 'shift-away-subtle', aria: { content: null } }); // all element-defined tooltips
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideAll();
  });
  sourceTooltip.disable();

  if (window.location.hash) {
    source = 'shared-url';
    originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-link"></span>';
    sourceTooltip.setContent('Currently loaded information sourced from shared torrent.parts link');
    parse(window.location.hash.split('#')[1]);
  }
}

async function parse(toLoad) {
  resetProperties();
  try {
    console.info('Attempting parse');
    parsed = await parseTorrent(toLoad);
    display();
    if (parsed.xs) {
      console.info('Magnet includes xs, attempting remote parse');
      parseRemote(parsed.xs);
    }
  } catch (e) {
    // maybe they put a URL to a torrent file in the magnet box?
    console.warn(e);
    if (source == 'magnet') {
      console.info('Attempting remote parse');
      parseRemote(toLoad);
    } else {
      // probably not. Just a bad file.
      notyf.error('Problem parsing input. Is this a .torrent file?');
      console.error('Problem parsing input');
    }
  }
}

async function parseRemote(toLoad) {
  try {
    parsed = await new Promise((resolve, reject) => {
      parseTorrentRemote(toLoad, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
    source = 'remote-torrent-file';
    originalSourceIcon.innerHTML = '<span class="fa-duotone fa-solid fa-file-lines"></span>';
    sourceTooltip.setContent('Currently loaded information sourced from remotely fetched Torrent file');
    display();
  } catch (err) {
    console.warn(err);
    notyf.error('Problem remotely fetching that file or parsing result');
    resetProperties();
  }
}

function display() {
  console.log(parsed);

  hash.value = parsed.infoHash;
  name.value = parsed.name ? parsed.name : '';
  if (parsed.created) {
    created.value = parsed.created.toISOString().slice(0, 19);
    created.type = 'datetime-local';
  } else {
    created.type = 'text';
  }
  createdBy.value = parsed.createdBy ? ' by ' + parsed.createdBy : '';
  comment.value = parsed.comment ? parsed.comment : '';
  pieces.value = parsed.pieces ? parsed.pieces.length.toLocaleString() + ' ' + bytes.format(parsed.pieceLength, { decimalPlaces: 1, unitSeparator: ' ' }) + ' pieces (last piece ' + bytes.format(parsed.lastPieceLength, { decimalPlaces: 1, unitSeparator: ' ' }) + ')' : '';

  announce.innerHTML = '';
  if (parsed.announce && parsed.announce.length) {
    for (let i = 0; i < parsed.announce.length; i++) {
      let row = document.createElement('div');
      row.className = 'announce';
      row.dataset.index = i;
      let tracker = document.createElement('input');
      tracker.type = 'text';
      tracker.value = parsed.announce[i];
      tracker.dataset.index = i;
      tracker.dataset.group = 'announce';
      tracker.setAttribute('aria-label', 'Tracker URL #' + i);
      tracker.addEventListener('input', propertyChange);
      row.appendChild(tracker);
      let remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.dataset.index = i;
      remove.innerHTML = '<span class="fa-regular fa-trash"></span>';
      remove.setAttribute('aria-label', 'Remove tracker #' + i);
      remove.addEventListener('click', removeRow);
      row.appendChild(remove);
      announce.appendChild(row);
    }
    // } else {
    //   announce.innerHTML = '<em>No trackers specified in the URL/File provided</em>';
  }

  urlList.innerHTML = '';
  if (parsed.urlList && parsed.urlList.length) {
    for (let i = 0; i < parsed.urlList.length; i++) {
      let row = document.createElement('div');
      row.className = 'urlList';
      row.dataset.index = i;
      let webseed = document.createElement('input');
      webseed.type = 'text';
      webseed.value = parsed.urlList[i];
      webseed.dataset.index = i;
      webseed.dataset.group = 'urlList';
      webseed.setAttribute('aria-label', 'Webseed URL #' + i);
      webseed.addEventListener('input', propertyChange);
      row.appendChild(webseed);
      let remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.dataset.index = i;
      remove.innerHTML = '<span class="fa-regular fa-trash"></span>';
      remove.setAttribute('aria-label', 'Remove webseed #' + i);
      remove.addEventListener('click', removeRow);
      row.appendChild(remove);
      urlList.appendChild(row);
    }
    // } else {
    //   urlList.innerHTML = '<em>No webseed URLs in the URL/File provided</em>';
  }

  files.innerHTML = '';
  if (parsed.files && parsed.files.length) {
    getFiles.style.display = 'none';
    if (parsed.files.length < 100) {
      for (let file of parsed.files) {
        let icon = getFileIcon(file.name);
        files.appendChild(createFileRow(icon, file.name, file.length));
      }
    } else {
      for (let i = 0; i < 100; i++) {
        let icon = getFileIcon(parsed.files[i].name);
        files.appendChild(createFileRow(icon, parsed.files[i].name, parsed.files[i].length));
      }
      files.appendChild(createFileRow('', '...and another ' + (parsed.files.length - 100) + ' more files', ''));
    }
    files.appendChild(createFileRow('folder-tree', '', parsed.length));
    openURLWrapper.href = toMagnetURI(parsed);
    downloadTorrentTooltip.setContent('Download Torrent file');
    downloadTorrent.addEventListener('click', saveTorrent);
    downloadTorrent.disabled = false;
  } else {
    if (client.torrents.length > 0) {
      getFiles.style.display = 'none';
      files.innerHTML = '<output class="ellipsis">Attempting fetching of files from Webtorrent</output>';
    } else {
      getFiles.style.display = 'block';
      files.innerHTML = '<output>Not included in the URL/File provided</output>';
    }
    downloadTorrentTooltip.setContent('Files metadata is required to generate a Torrent file. Try fetching files list from WebTorrent.');
    downloadTorrent.removeEventListener('click', saveTorrent);
    downloadTorrent.disabled = true;
  }

  copyURL.setAttribute('data-clipboard-text', window.location.origin + '#' + toMagnetURI(parsed));
  copyMagnet.setAttribute('data-clipboard-text', toMagnetURI(parsed));

  examples.style.display = 'none';
  properties.style.display = 'flex';

  window.location.hash = toMagnetURI(parsed);

  if (parsed.name) {
    document.title = 'Torrent Parts | ' + parsed.name;
  } else {
    document.title = "Torrent Parts | Inspect and edit what's in your Torrent file or Magnet link";
  }

  sourceTooltip.enable();
}

function createFileRow(icon, name, size) {
  let row = document.createElement('tr');
  let iconcell = document.createElement('td');
  if (icon) iconcell.innerHTML = '<span class="fa-regular fa-' + icon + '"></span>';
  row.appendChild(iconcell);
  let namecell = document.createElement('td');
  namecell.textContent = name;
  row.appendChild(namecell);
  let totalcell = document.createElement('td');
  totalcell.innerHTML = bytes.format(size, { decimalPlaces: 1, unitSeparator: ' ' });
  row.appendChild(totalcell);
  return row;
}

// File extensions by icon. Anything not listed falls back to the kind of its MIME type.
const FILE_ICONS = {
  'file-zipper': ['zip', '7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'tbz2', 'xz', 'txz', 'zst', 'lz', 'lzma', 'cab', 'iso', 'img', 'dmg', 'nrg', 'mdf', 'mds', 'vhd', 'vhdx', 'vmdk', 'qcow2'],
  'file-music': ['cue', 'm3u', 'm3u8', 'pls'],
  'file-check': ['md5', 'sha1', 'sha256', 'sha512', 'sfv', 'sig', 'asc', 'gpg', 'par2'],
  'file-binary': ['exe', 'msi', 'apk', 'deb', 'rpm', 'appimage', 'pkg', 'jar', 'bin', 'dll'],
  'file-code': ['json', 'xml', 'html', 'htm', 'css', 'js', 'py', 'sh', 'yml', 'yaml', 'toml', 'ini'],
  'file-word': ['doc', 'docx', 'odt', 'rtf'],
  'file-spreadsheet': ['xls', 'xlsx', 'ods', 'csv', 'tsv'],
  'file-powerpoint': ['ppt', 'pptx', 'odp'],
  'file-lines': ['pdf', 'txt', 'nfo', 'md', 'log', 'epub', 'mobi', 'azw', 'azw3', 'fb2', 'djvu', 'cbz', 'cbr', 'cb7', 'srt', 'vtt', 'ass', 'ssa', 'sub', 'idx', 'sup'],
};
const ICON_BY_EXTENSION = new Map(Object.entries(FILE_ICONS).flatMap(([icon, extensions]) => extensions.map((extension) => [extension, icon])));
const ICON_BY_MIME_KIND = { audio: 'file-audio', video: 'file-video', image: 'file-image', text: 'file-lines' };

/**
 * Picks the Font Awesome icon for a file in the files list. Every icon it returns must be in the Kit.
 * @param {string} name The file's name.
 * @returns {string} An icon name without the `fa-` prefix.
 */
function getFileIcon(name) {
  const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (ICON_BY_EXTENSION.has(extension)) return ICON_BY_EXTENSION.get(extension);
  if (/^(r\d{2}|\d{3})$/.test(extension)) return 'file-zipper'; // split archive parts such as .r00 and .001
  if (/^(md5|sha\d*)sums?$/i.test(name)) return 'file-check'; // checksum lists such as SHA256SUMS
  return ICON_BY_MIME_KIND[(mime.lookup(name) || '').split('/')[0]] || 'file';
}

function propertyChange(e) {
  if (this.dataset.group) {
    parsed[this.dataset.group][this.dataset.index] = this.value ? this.value : '';
  } else {
    parsed[this.id] = this.value ? this.value : '';
  }
  window.location.hash = toMagnetURI(parsed);
  updateModified();
}

function resetProperties() {
  document.getElementById('magnet').value = '';
  document.getElementById('torrent').value = '';
  examples.style.display = 'flex';
  properties.style.display = 'none';
  name.value = '';
  created.value = '';
  createdBy.value = '';
  comment.value = '';
  hash.value = '';
  announce.innerHTML = '';
  urlList.innerHTML = '';
  client.torrents.forEach((torrent) => torrent.destroy());
  getFiles.style.display = 'block';
  files.innerHTML = '';
  window.location.hash = '';
  copyURL.setAttribute('data-clipboard-text', '');
  copyMagnet.setAttribute('data-clipboard-text', '');
  document.title = "Torrent Parts | Inspect and edit what's in your Torrent file or Magnet link";
  sourceTooltip.disable();
}

async function addCurrentTrackers() {
  addTrackers.className = 'disabled';
  addTrackers.innerHTML = 'Adding...';
  try {
    let response = await fetch('https://newtrackon.com/api/stable'); // get trackers with 95% uptime
    let trackers = await response.text();
    parsed.announce = (parsed.announce || []).concat(trackers.split('\n\n'));
    parsed.announce.push('http://bt1.archive.org:6969/announce');
    parsed.announce.push('http://bt2.archive.org:6969/announce');
    parsed.announce = parsed.announce.filter((v, i) => v && parsed.announce.indexOf(v) === i); // remove duplicates and empties
    notyf.success('Added known working trackers from newTrackon');
    updateModified();
  } catch (e) {
    notyf.error('Problem fetching trackers from newTrackon');
    console.warn(e);
  }
  addTrackers.className = '';
  addTrackers.innerHTML = 'Add Known Working Trackers';
  display();
}

function addRow() {
  parsed[this.dataset.type].unshift('');
  display();
}

function removeRow() {
  parsed[this.parentElement.className].splice(this.parentElement.dataset.index, 1);
  display();
}

function removeAllRows(type) {
  parsed[type] = [];
  updateModified();
  display();
}

function updateModified() {
  parsed.created = new Date();
  parsed.createdBy = 'Torrent Parts <https://torrent.parts/>';
  if (parsed.created) {
    created.value = parsed.created.toISOString().slice(0, 19);
    created.type = 'datetime-local';
  } else {
    created.type = 'text';
  }
  createdBy.value = parsed.createdBy ? ' by ' + parsed.createdBy : '';
}

function getFilesFromPeers() {
  console.info('Attempting fetching files from Webtorrent...');
  getFiles.style.display = 'none';
  parsed.announce = parsed.announce || [];
  // Only wss:// trackers work in the browser, and these stay in every exported link and file, so list only proven ones.
  parsed.announce.push('wss://tracker.webtorrent.dev');
  parsed.announce.push('wss://tracker.openwebtorrent.com');
  parsed.announce.push('wss://tracker.novage.com.ua');
  parsed.announce = parsed.announce.filter((v, i) => v && parsed.announce.indexOf(v) === i); // remove duplicates and empties
  client.add(toMagnetURI(parsed), (torrent) => {
    parsed.info = Object.assign({}, torrent.info); // clone object
    parsed.files = torrent.files;
    parsed.infoBuffer = torrent.infoBuffer;
    parsed.length = torrent.length;
    parsed.lastPieceLength = torrent.lastPieceLength;
    updateModified();
    display();
    notyf.success('Fetched file details from Webtorrent peers');
    torrent.destroy();
  });
  display();
}

function saveTorrent() {
  const data = toTorrentFile(parsed);
  const blob = new Blob([data], { type: 'application/x-bittorrent' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = parsed.name + '.torrent';
  a.click();
  URL.revokeObjectURL(url);
}

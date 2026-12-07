export {};

const PERMANENT_PROFILES = [
  {
    userId: '1501918788105408614',
    name: 'vanish',
    catSrc: './cats/bongo-cat.png',
    catClass: 'cat-bongo',
    offsetEarDelay: false,
  },
  {
    userId: '1376911185152053370',
    name: 'kissie',
    catSrc: './cats/bongo-cat.png',
    catClass: 'cat-bongo',
    offsetEarDelay: true,
  },
];

const LANYARD_REST_BASE = 'https://api.lanyard.rest/v1/users';
const LANYARD_WS_URL = 'wss://api.lanyard.rest/socket';
const LANYARD_INVITE_URL = 'https://discord.gg/lanyard';
const FALLBACK_BG_GIF = './bg-cat-hq.webp';

const VIDEO_ID = 'zQIu1V1ZzC4';
const START_SECONDS = 90; // 1:30

const STATUS_LABELS = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  offline: 'Offline',
};

const slots = PERMANENT_PROFILES.map(() => ({
  state: 'loading',
  data: null,
  errorMessage: null,
  avatarFailed: false,
}));

const cardArticles = [];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isValidDiscordId(raw) {
  return /^\d{17,20}$/.test(String(raw).trim());
}

function getDiscordAvatarUrl(user, size = 512) {
  if (user.avatar) {
    const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=${size}`;
  }
  return getFallbackEmbedAvatar(user.id, user.discriminator);
}

function getFallbackEmbedAvatar(userId, discriminator) {
  try {
    const index =
      discriminator && discriminator !== '0'
        ? Number(discriminator) % 5
        : Number((BigInt(userId) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  } catch {
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  }
}

function getAvatarDecorationUrl(user) {
  const asset = user.avatar_decoration_data?.asset;
  if (!asset) return null;
  return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=240&passthrough=true`;
}

function getActivityAssetUrl(asset, applicationId) {
  if (!asset) return null;
  if (asset.startsWith('mp:external/')) {
    return `https://media.discordapp.net/${asset.slice('mp:'.length)}`;
  }
  if (asset.startsWith('spotify:')) {
    return `https://i.scdn.co/image/${asset.slice('spotify:'.length)}`;
  }
  if (asset.startsWith('http://') || asset.startsWith('https://')) {
    return asset;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png?size=256`;
  }
  return null;
}

function getEmojiUrl(emoji) {
  if (!emoji?.id) return null;
  return `https://cdn.discordapp.com/emojis/${emoji.id}.${emoji.animated ? 'gif' : 'webp'}?size=48`;
}

function formatDurationMs(ms) {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function formatTime(sec) {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createCardEarsSvg(offsetDelay) {
  return `
    <svg
      aria-hidden="true"
      viewBox="0 0 340 52"
      fill="none"
      class="card-ears${offsetDelay ? ' offset' : ''}"
    >
      <g class="ear-left">
        <path d="M18 51 C17 29 24 10 37 4 C51 -1 81 18 109 46 L18 51 Z" fill="#ffe5ef" />
        <path d="M19 49 C18 28 24.5 10 37 4.5 C50.5 -0.5 79.5 18 106 44" stroke="#f29cb9" stroke-width="1.8" stroke-linecap="round" />
        <path d="M33 41 C32.5 27 36.5 15 43 12.5 C52 9.5 68 22 83 38 Z" fill="#ffacc9" />
      </g>
      <g class="ear-right">
        <path d="M322 51 C323 29 316 10 303 4 C289 -1 259 18 231 46 L322 51 Z" fill="#ffe5ef" />
        <path d="M321 49 C322 28 315.5 10 303 4.5 C289.5 -0.5 260.5 18 234 44" stroke="#f29cb9" stroke-width="1.8" stroke-linecap="round" />
        <path d="M307 41 C307.5 27 303.5 15 297 12.5 C288 9.5 272 22 257 38 Z" fill="#ffacc9" />
      </g>
    </svg>
  `;
}

function createWhiskersSvg() {
  return `
    <svg aria-hidden="true" viewBox="0 0 240 60" fill="none" class="whiskers-overlay">
      <path d="M8 17 Q28 15 48 18" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
      <path d="M14 31 Q32 29 48 28" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
      <path d="M17 45 Q34 41 50 37" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
      <ellipse cx="120" cy="28" rx="11" ry="7.2" fill="#FAD648" stroke="#141414" stroke-width="3.8" />
      <path d="M232 17 Q212 15 192 18" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
      <path d="M226 31 Q208 29 192 28" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
      <path d="M223 45 Q206 41 190 37" stroke="#141414" stroke-width="4.6" stroke-linecap="round" />
    </svg>
  `;
}

function createEnvelopeSlot() {
  const slot = document.createElement('div');
  slot.className = 'envelope-slot';
  slot.innerHTML = `
    <button
      id="love-envelope-btn"
      type="button"
      class="envelope-btn"
      aria-label="Open love letter (1 unread)"
      title="Open love letter"
    >
      <div class="envelope-stage">
        <span class="envelope-notif" aria-hidden="true">1</span>
        <div class="envelope-back" aria-hidden="true"></div>
        <div class="envelope-mini-letter" aria-hidden="true">
          <span class="mini-line short"></span>
          <span class="mini-line"></span>
          <span class="mini-line"></span>
          <span class="mini-heart">&#9829;</span>
        </div>
        <div class="envelope-front" aria-hidden="true">
          <svg viewBox="0 0 96 66" fill="none">
            <path d="M1 4 L48 36 L1 62 Z" fill="#ffeaf2" />
            <path d="M95 4 L48 36 L95 62 Z" fill="#ffe2ed" />
            <path
              d="M1 63 L42 32 Q48 28 54 32 L95 63 Q94 65 90 65 L6 65 Q2 65 1 63 Z"
              fill="#fff4f8"
              stroke="#f29cb9"
              stroke-width="1.3"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div class="envelope-flap" aria-hidden="true">
          <svg viewBox="0 0 96 40" fill="none">
            <path
              d="M2 2 Q4 1 8 1 L88 1 Q92 1 94 2 L51 36 Q48 39 45 36 Z"
              fill="#ffd9e8"
              stroke="#f29cb9"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div class="envelope-seal" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor" class="seal-heart">
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        </div>
        <div class="envelope-hearts-burst" aria-hidden="true">
          <span class="burst-heart h1">&#9829;</span>
          <span class="burst-heart h2">&#9829;</span>
          <span class="burst-heart h3">&#9829;</span>
          <span class="burst-heart h4">&#9829;</span>
        </div>
      </div>
      <span class="envelope-label">open me</span>
    </button>
  `;
  return slot;
}

function buildCardsShell() {
  const container = document.getElementById('cards-container');
  if (!container) return;

  container.innerHTML = '';

  PERMANENT_PROFILES.forEach((profile, index) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'card-wrapper';
    wrapper.innerHTML = `
      ${createCardEarsSvg(profile.offsetEarDelay)}
      <div aria-hidden="true" class="cat-contact-shadow"></div>
      <img
        src="${escapeHtml(profile.catSrc)}"
        alt=""
        aria-hidden="true"
        draggable="false"
        class="top-cat ${escapeHtml(profile.catClass)}"
      />
      <article class="profile-card"></article>
    `;

    const article = wrapper.querySelector('article');
    cardArticles[index] = article;
    container.appendChild(wrapper);
    renderCardContent(index);

    if (index === 0) {
      container.appendChild(createEnvelopeSlot());
    }
  });
}

function renderCardContent(index) {
  const article = cardArticles[index];
  if (!article) return;

  const profile = PERMANENT_PROFILES[index];
  const slot = slots[index];

  // Loading state
  if (slot.state === 'loading' && !slot.data) {
    article.innerHTML = `
      <div class="avatar-wrap">
        <div class="avatar-skeleton"></div>
        ${createWhiskersSvg()}
      </div>
      <div class="name-skeleton"></div>
    `;
    return;
  }

  // Fallback state (not monitored / error)
  if (slot.state === 'not_monitored' || slot.state === 'error' || !slot.data) {
    const fallbackAvatar = getFallbackEmbedAvatar(profile.userId);
    article.innerHTML = `
      <button
        type="button"
        title="Refresh Lanyard presence"
        aria-label="Refresh ${escapeHtml(profile.name)} presence"
        class="refresh-btn"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-md">
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </svg>
      </button>

      <div class="avatar-section">
        <div class="avatar-wrap">
          <img
            src="${escapeHtml(fallbackAvatar)}"
            alt="${escapeHtml(profile.name)} avatar"
            referrerpolicy="no-referrer"
            class="avatar-img"
          />
          ${createWhiskersSvg()}
          <span title="Offline / Not synced" class="status-dot status-offline"></span>
        </div>
        <h2 class="profile-name">${escapeHtml(profile.name)}</h2>
      </div>

      ${
        slot.state === 'not_monitored'
          ? `<div class="sync-footer">
              <a href="${LANYARD_INVITE_URL}" target="_blank" rel="noopener noreferrer" class="sync-link">
                Join discord.gg/lanyard to sync
              </a>
            </div>`
          : ''
      }
    `;

    const refreshBtn = article.querySelector('.refresh-btn');
    refreshBtn?.addEventListener('click', () => {
      void refreshSlot(index);
    });
    return;
  }

  // Connected state
  const data = slot.data;
  const user = data.discord_user;
  const discordDisplayName = user.global_name || user.display_name || user.username;
  const avatarUrl = getDiscordAvatarUrl(user, 512);
  const decorationUrl = getAvatarDecorationUrl(user);
  const status = data.discord_status || 'offline';
  const statusLabel = STATUS_LABELS[status] || 'Offline';

  const activities = Array.isArray(data.activities) ? data.activities : [];
  const customStatus = activities.find((act) => act.type === 4);
  const customEmojiUrl = getEmojiUrl(customStatus?.emoji);
  const primaryActivity = activities.find(
    (act) => act.type !== 4 && !(data.listening_to_spotify && act.id === 'spotify:1')
  );

  const spotify = data.listening_to_spotify && data.spotify ? data.spotify : null;
  const hasBottomBar = Boolean(spotify || primaryActivity);

  const handleText =
    discordDisplayName !== profile.name
      ? `${discordDisplayName} · @${user.username}`
      : `@${user.username}`;

  const now = Date.now();
  let bottomBarHtml = '';

  if (spotify) {
    const duration = Math.max(1000, spotify.timestamps.end - spotify.timestamps.start);
    const elapsed = Math.min(duration, Math.max(0, now - spotify.timestamps.start));
    bottomBarHtml = `
      <div class="activity-footer">
        <img
          src="${escapeHtml(spotify.album_art_url)}"
          alt="${escapeHtml(spotify.album)}"
          referrerpolicy="no-referrer"
          class="activity-thumb"
        />
        <div class="activity-body">
          <div class="activity-title-row">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="spotify-icon">
              <circle cx="8" cy="18" r="4" />
              <path d="M12 18V2l7 4" />
            </svg>
            <span class="activity-title-text">${escapeHtml(spotify.song)}</span>
          </div>
          <div class="activity-sub-row">
            <span class="activity-sub-text">${escapeHtml(spotify.artist)}</span>
            <span class="activity-duration font-mono-tabular" data-timer-kind="spotify" data-start="${spotify.timestamps.start}" data-end="${spotify.timestamps.end}">
              ${formatDurationMs(elapsed)}
            </span>
          </div>
        </div>
      </div>
    `;
  } else if (primaryActivity) {
    const thumb = getActivityAssetUrl(
      primaryActivity.assets?.large_image,
      primaryActivity.application_id
    );
    const subText = primaryActivity.details || primaryActivity.state || statusLabel;
    const startTs = primaryActivity.timestamps?.start;
    bottomBarHtml = `
      <div class="activity-footer">
        ${
          thumb
            ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(primaryActivity.name)}" referrerpolicy="no-referrer" class="activity-thumb" />`
            : `<div class="activity-thumb-fallback">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-md">
                  <line x1="6" x2="10" y1="11" y2="11" />
                  <line x1="8" x2="8" y1="9" y2="13" />
                  <line x1="15" x2="15.01" y1="12" y2="12" />
                  <line x1="18" x2="18.01" y1="10" y2="10" />
                  <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
                </svg>
              </div>`
        }
        <div class="activity-body">
          <p class="activity-title-text">${escapeHtml(primaryActivity.name)}</p>
          <div class="activity-sub-row">
            <span class="activity-sub-text">${escapeHtml(subText)}</span>
            ${
              startTs
                ? `<span class="activity-duration font-mono-tabular" data-timer-kind="activity" data-start="${startTs}">${formatDurationMs(now - startTs)}</span>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  let customStatusHtml = '';
  if (customStatus && (customStatus.state || customStatus.emoji)) {
    const emojiPart = customEmojiUrl
      ? `<img src="${escapeHtml(customEmojiUrl)}" alt="${escapeHtml(customStatus.emoji?.name || '')}" referrerpolicy="no-referrer" class="custom-emoji-img" />`
      : customStatus.emoji?.name
        ? `<span class="custom-emoji-char">${escapeHtml(customStatus.emoji.name)}</span>`
        : '';
    const statePart = customStatus.state
      ? `<span class="custom-status-text">${escapeHtml(customStatus.state)}</span>`
      : '';
    customStatusHtml = `<div class="custom-status">${emojiPart}${statePart}</div>`;
  }

  const avatarHtml = !slot.avatarFailed
    ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(profile.name)} Discord avatar" referrerpolicy="no-referrer" class="avatar-img" data-role="avatar" />`
    : `<div class="avatar-fallback-initials">${escapeHtml(profile.name.slice(0, 2).toUpperCase())}</div>`;

  article.innerHTML = `
    ${
      !slot.avatarFailed
        ? `<img src="${escapeHtml(avatarUrl)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" class="card-bg-avatar" />`
        : ''
    }
    <div aria-hidden="true" class="card-bg-tint"></div>

    <div class="avatar-section${hasBottomBar ? ' has-bottom-bar' : ''}">
      <div class="avatar-wrap">
        ${avatarHtml}
        ${
          decorationUrl
            ? `<img src="${escapeHtml(decorationUrl)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" class="avatar-decoration" />`
            : ''
        }
        ${createWhiskersSvg()}
        <span title="${escapeHtml(statusLabel)}" aria-label="${escapeHtml(statusLabel)}" class="status-dot status-${escapeHtml(status)}"></span>
      </div>

      <h2 class="profile-name">${escapeHtml(profile.name)}</h2>
      <p class="profile-handle">${escapeHtml(handleText)}</p>
      ${customStatusHtml}
    </div>

    ${bottomBarHtml}
  `;

  const avatarImg = article.querySelector('[data-role="avatar"]');
  avatarImg?.addEventListener('error', () => {
    slot.avatarFailed = true;
    renderCardContent(index);
  });
}

function updateActivityTimers() {
  const now = Date.now();
  const nodes = document.querySelectorAll('[data-timer-kind]');
  nodes.forEach((node) => {
    const kind = node.getAttribute('data-timer-kind');
    const start = Number(node.getAttribute('data-start'));
    if (!Number.isFinite(start)) return;

    if (kind === 'spotify') {
      const end = Number(node.getAttribute('data-end'));
      const duration = Math.max(1000, end - start);
      const elapsed = Math.min(duration, Math.max(0, now - start));
      node.textContent = formatDurationMs(elapsed);
    } else {
      node.textContent = formatDurationMs(now - start);
    }
  });
}

async function fetchLanyardUser(userId) {
  const cleaned = String(userId).trim();
  if (!isValidDiscordId(cleaned)) {
    return { ok: false, errorMessage: 'Invalid Discord User ID.' };
  }

  try {
    const res = await fetch(`${LANYARD_REST_BASE}/${cleaned}`);
    const json = await res.json().catch(() => null);

    if (res.ok && json?.success && json?.data) {
      return { ok: true, data: json.data };
    }

    const code = json?.error?.code;
    if (res.status === 404 || code === 'user_not_monitored') {
      return {
        ok: false,
        notMonitored: true,
        errorMessage: 'User is not monitored by Lanyard yet.',
      };
    }

    return {
      ok: false,
      errorMessage: json?.error?.message || `HTTP ${res.status}`,
    };
  } catch {
    return { ok: false, errorMessage: 'Network error reaching api.lanyard.rest.' };
  }
}

async function refreshSlot(index) {
  const profile = PERMANENT_PROFILES[index];
  if (!profile) return;

  slots[index].state = 'loading';
  renderCardContent(index);

  const result = await fetchLanyardUser(profile.userId);
  if (result.ok && result.data) {
    slots[index].state = 'connected';
    slots[index].data = result.data;
    slots[index].errorMessage = null;
    slots[index].avatarFailed = false;
  } else {
    slots[index].state = result.notMonitored ? 'not_monitored' : 'error';
    slots[index].data = null;
    slots[index].errorMessage = result.errorMessage || 'Could not connect to Lanyard.';
  }
  renderCardContent(index);
}

function applyPresenceForUserId(uid, data) {
  PERMANENT_PROFILES.forEach((profile, idx) => {
    if (profile.userId === uid) {
      const prevAvatar = slots[idx].data?.discord_user?.avatar;
      slots[idx].state = 'connected';
      slots[idx].data = data;
      slots[idx].errorMessage = null;
      if (prevAvatar !== data.discord_user?.avatar) {
        slots[idx].avatarFailed = false;
      }
      renderCardContent(idx);
    }
  });
}

function connectLanyardSocket() {
  const activeIds = PERMANENT_PROFILES.map((p) => p.userId).filter(isValidDiscordId);
  if (activeIds.length === 0) return;

  let ws = null;
  let heartbeatTimer = null;
  let reconnectTimer = null;

  const cleanup = () => {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (ws) {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;
      ws.close();
      ws = null;
    }
  };

  const connect = () => {
    cleanup();
    ws = new WebSocket(LANYARD_WS_URL);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.op === 1 && msg.d?.heartbeat_interval) {
          ws.send(
            JSON.stringify({
              op: 2,
              d: { subscribe_to_ids: activeIds },
            })
          );
          heartbeatTimer = window.setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ op: 3 }));
            }
          }, msg.d.heartbeat_interval);
        }

        if (msg.op === 0) {
          if (msg.t === 'INIT_STATE' && msg.d && typeof msg.d === 'object') {
            Object.entries(msg.d).forEach(([uid, payload]) => {
              if (payload && payload.discord_user) {
                applyPresenceForUserId(uid, payload);
              }
            });
          } else if (msg.t === 'PRESENCE_UPDATE' && msg.d) {
            const payload = msg.d;
            const uid = payload.discord_user?.id || payload.user_id;
            if (uid && payload.discord_user) {
              applyPresenceForUserId(uid, payload);
            }
          }
        }
      } catch {
        // Ignore malformed frames
      }
    };

    ws.onclose = () => {
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      reconnectTimer = window.setTimeout(connect, 4000);
    };

    ws.onerror = () => {
      ws?.close();
    };
  };

  connect();
}

function initMusicPlayer() {
  const toggleBtn = document.getElementById('music-toggle-btn');
  const toggleIcon = document.getElementById('music-toggle-icon');
  const restartBtn = document.getElementById('music-restart-btn');
  const muteBtn = document.getElementById('music-mute-btn');
  const muteIcon = document.getElementById('music-mute-icon');
  const timeEl = document.getElementById('music-time');
  const hostEl = document.getElementById('yt-player-host');

  if (!toggleBtn || !restartBtn || !muteBtn || !timeEl || !hostEl) return;

  let player = null;
  let isReady = false;
  let isPlaying = false;
  let isMuted = false;
  let needsGesture = false;
  let userPaused = false;
  let started = false;
  let currentTime = START_SECONDS;

  const PLAY_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-sm play-offset"><polygon points="6 3 20 12 6 21 6 3" /></svg>`;
  const PAUSE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-sm"><rect x="14" y="4" width="4" height="16" rx="1" /><rect x="6" y="4" width="4" height="16" rx="1" /></svg>`;
  const VOL_ON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-sm"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" /></svg>`;
  const VOL_OFF_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-sm"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><line x1="22" x2="16" y1="9" y2="15" /><line x1="16" x2="22" y1="9" y2="15" /></svg>`;

  const syncUi = () => {
    toggleBtn.disabled = !isReady;
    restartBtn.disabled = !isReady;
    muteBtn.disabled = !isReady;

    toggleBtn.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
    toggleBtn.setAttribute('title', isPlaying ? 'Pause' : 'Play from 1:30');
    if (toggleIcon) toggleIcon.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;

    muteBtn.setAttribute('aria-label', isMuted ? 'Unmute music' : 'Mute music');
    muteBtn.setAttribute('title', isMuted ? 'Unmute' : 'Mute');
    if (muteIcon) muteIcon.innerHTML = isMuted ? VOL_OFF_SVG : VOL_ON_SVG;

    timeEl.textContent =
      needsGesture && !isPlaying ? 'Click anywhere to play · 01:30' : formatTime(currentTime);
  };

  syncUi();

  const createYtPlayer = () => {
    if (player || !window.YT?.Player) return;

    player = new window.YT.Player(hostEl, {
      videoId: VIDEO_ID,
      width: 240,
      height: 240,
      playerVars: {
        autoplay: 1,
        start: START_SECONDS,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (e) => {
          const p = e.target;
          isReady = true;
          p.unMute?.();
          p.setVolume?.(80);
          isMuted = false;
          p.seekTo(START_SECONDS, true);
          p.playVideo();
          syncUi();

          window.setTimeout(() => {
            if (userPaused) return;
            const st = p.getPlayerState?.();
            if (st !== 1 && st !== 3) {
              needsGesture = true;
              syncUi();
            }
          }, 500);
        },
        onStateChange: (e) => {
          const state = e.data;
          if (state === 1) {
            started = true;
            isPlaying = true;
            needsGesture = false;
            e.target.unMute?.();
            isMuted = false;
            syncUi();
          } else if (state === 2) {
            isPlaying = false;
            syncUi();
          } else if (state === 0) {
            e.target.seekTo(START_SECONDS, true);
            e.target.playVideo();
          }
        },
      },
    });

    window.setInterval(() => {
      if (!player) return;
      const t = player.getCurrentTime?.();
      if (typeof t === 'number' && !Number.isNaN(t) && t > 0) {
        currentTime = t;
        syncUi();
      }
    }, 500);
  };

  if (window.YT?.Player) {
    createYtPlayer();
  } else {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      createYtPlayer();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  }

  const handleFirstInteraction = () => {
    if (started || userPaused || !player) return;
    const st = player.getPlayerState?.();
    if (st !== 1 && st !== 3) {
      player.unMute?.();
      player.setVolume?.(80);
      isMuted = false;
      const t = player.getCurrentTime?.() ?? 0;
      if (t < START_SECONDS - 1) {
        player.seekTo(START_SECONDS, true);
      }
      player.playVideo();
      needsGesture = false;
      syncUi();
    } else {
      started = true;
    }
  };

  window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
  window.addEventListener('touchstart', handleFirstInteraction, { passive: true });
  window.addEventListener('keydown', handleFirstInteraction);

  toggleBtn.addEventListener('click', () => {
    if (!player) return;
    if (isPlaying) {
      userPaused = true;
      player.pauseVideo();
      isPlaying = false;
    } else {
      userPaused = false;
      player.unMute?.();
      player.setVolume?.(80);
      isMuted = false;
      if ((player.getCurrentTime?.() ?? 0) < START_SECONDS - 1) {
        player.seekTo(START_SECONDS, true);
      }
      player.playVideo();
      needsGesture = false;
    }
    syncUi();
  });

  muteBtn.addEventListener('click', () => {
    if (!player) return;
    if (isMuted) {
      player.unMute();
      isMuted = false;
    } else {
      player.mute();
      isMuted = true;
    }
    syncUi();
  });

  restartBtn.addEventListener('click', () => {
    if (!player) return;
    userPaused = false;
    player.unMute?.();
    player.setVolume?.(80);
    isMuted = false;
    player.seekTo(START_SECONDS, true);
    player.playVideo();
    currentTime = START_SECONDS;
    needsGesture = false;
    syncUi();
  });
}

function initLoveEnvelope() {
  const envelopeBtn = document.getElementById('love-envelope-btn');
  const modal = document.getElementById('letter-modal');
  const backdrop = document.getElementById('letter-backdrop');
  const closeBtn = document.getElementById('letter-close-btn');

  if (!envelopeBtn || !modal || !backdrop || !closeBtn) return;

  let openTimer = null;
  let resetTimer = null;

  const openLetter = () => {
    if (openTimer !== null) window.clearTimeout(openTimer);
    if (resetTimer !== null) window.clearTimeout(resetTimer);

    envelopeBtn.classList.remove('is-opening');
    // Force reflow so clicking repeatedly replays the burst/flap animation cleanly
    void envelopeBtn.offsetWidth;
    envelopeBtn.classList.add('is-opening', 'is-read');

    openTimer = window.setTimeout(() => {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      closeBtn.focus();
    }, 430);
  };

  const closeLetter = () => {
    if (openTimer !== null) {
      window.clearTimeout(openTimer);
      openTimer = null;
    }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    resetTimer = window.setTimeout(() => {
      envelopeBtn.classList.remove('is-opening');
      envelopeBtn.focus();
    }, 240);
  };

  envelopeBtn.addEventListener('click', openLetter);
  closeBtn.addEventListener('click', closeLetter);
  backdrop.addEventListener('click', closeLetter);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) {
      closeLetter();
    }
  });
}

function init() {
  if (window.location.search) {
    window.history.replaceState({}, '', window.location.pathname);
  }

  const bgImg = document.getElementById('bg-gif');
  bgImg?.addEventListener('error', () => {
    if (bgImg.getAttribute('src') !== FALLBACK_BG_GIF) {
      bgImg.setAttribute('src', FALLBACK_BG_GIF);
    }
  });

  buildCardsShell();
  initLoveEnvelope();
  PERMANENT_PROFILES.forEach((_, idx) => {
    void refreshSlot(idx);
  });
  connectLanyardSocket();
  window.setInterval(updateActivityTimers, 1000);
  initMusicPlayer();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

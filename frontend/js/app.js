/* ═══════════════════════════════════════════════════════════
   ESTÉTICA LUMIÈRE — Chat Application Logic
   ═══════════════════════════════════════════════════════════ */

const API_BASE = '';

// ─── STATE ─────────────────────────────────────────────────
let chats = [];
let activeChatId = null;
let isSending = false;

// ─── DOM ELEMENTS ──────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const chatListEl = $('#chat-list');
const messagesEl = $('#messages');
const messagesContainer = $('#messages-container');
const messageInput = $('#message-input');
const btnSend = $('#btn-send');
const btnNewChat = $('#btn-new-chat');
const btnNewChatEmpty = $('#btn-new-chat-empty');
const btnContext = $('#btn-context');
const btnBack = $('#btn-back');
const btnDeleteChat = $('#btn-delete-chat');
const emptyState = $('#empty-state');
const chatView = $('#chat-view');
const chatHeaderName = $('#chat-header-name');
const chatHeaderPhone = $('#chat-header-phone');
const typingIndicator = $('#typing-indicator');
const searchInput = $('#search-input');

// Modal elements
const modalOverlay = $('#modal-overlay');
const modalClose = $('#modal-close');
const modalCancel = $('#modal-cancel');
const modalCreate = $('#modal-create');
const inputName = $('#input-name');
const inputPhone = $('#input-phone');

// ─── INITIALIZATION ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);

async function init() {
  bindEvents();
  await loadChats();
  renderChatList();
}

// ─── EVENT BINDING ─────────────────────────────────────────
function bindEvents() {
  // New chat buttons
  btnNewChat.addEventListener('click', openModal);
  btnNewChatEmpty.addEventListener('click', openModal);

  // Context page
  btnContext.addEventListener('click', () => {
    window.location.href = '/context';
  });

  // Modal
  modalClose.addEventListener('click', closeModal);
  modalCancel.addEventListener('click', closeModal);
  modalCreate.addEventListener('click', handleCreateChat);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  // Modal enter key
  inputPhone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleCreateChat();
  });
  inputName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') inputPhone.focus();
  });

  // Send message
  btnSend.addEventListener('click', sendMessage);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Auto-resize textarea
  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
    btnSend.disabled = !messageInput.value.trim();
  });

  // Delete chat
  btnDeleteChat.addEventListener('click', handleDeleteChat);

  // Back button (mobile)
  btnBack.addEventListener('click', () => {
    chatView.classList.add('hidden');
    emptyState.classList.remove('hidden');
    const sidebar = $('#sidebar');
    sidebar.classList.remove('hidden-mobile');
    activeChatId = null;
    renderChatList();
  });

  // Search
  searchInput.addEventListener('input', () => {
    renderChatList(searchInput.value.trim().toLowerCase());
  });
}

// ─── API CALLS ─────────────────────────────────────────────
async function loadChats() {
  try {
    const res = await fetch(`${API_BASE}/api/chats`);
    const data = await res.json();
    chats = data.chats || [];
  } catch (err) {
    console.error('Error loading chats:', err);
    chats = [];
  }
}

async function createChat(name, phone) {
  const res = await fetch(`${API_BASE}/api/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone })
  });
  const data = await res.json();
  return data.chat;
}

async function deleteChat(chatId) {
  await fetch(`${API_BASE}/api/chats/${chatId}`, { method: 'DELETE' });
}

async function loadMessages(chatId) {
  const res = await fetch(`${API_BASE}/api/chats/${chatId}/messages`);
  const data = await res.json();
  return data.messages || [];
}

async function sendChatMessage(chatId, message) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chatId, message })
  });
  const data = await res.json();
  if (!res.ok || !data.reply) {
    throw new Error(data.error || data.details || 'Error desconocido');
  }
  return data.reply;
}

async function getWelcomeMessage(chatId) {
  const res = await fetch(`${API_BASE}/api/chat/welcome`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chatId })
  });
  const data = await res.json();
  return data.reply;
}

// ─── CHAT LIST RENDERING ──────────────────────────────────
function renderChatList(filter = '') {
  chatListEl.innerHTML = '';

  const filtered = filter
    ? chats.filter(c =>
        c.name.toLowerCase().includes(filter) ||
        c.phone.toLowerCase().includes(filter)
      )
    : chats;

  if (filtered.length === 0 && !filter) {
    chatListEl.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: var(--text-tertiary); font-size: 13px;">
        No hay chats aún.<br/>Creá uno nuevo para comenzar.
      </div>
    `;
    return;
  }

  if (filtered.length === 0 && filter) {
    chatListEl.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: var(--text-tertiary); font-size: 13px;">
        No se encontraron resultados
      </div>
    `;
    return;
  }

  // Sort by last message time (most recent first)
  const sorted = [...filtered].sort((a, b) => {
    const timeA = new Date(a.lastMessageTime || a.createdAt).getTime();
    const timeB = new Date(b.lastMessageTime || b.createdAt).getTime();
    return timeB - timeA;
  });

  sorted.forEach(chat => {
    const el = document.createElement('div');
    el.className = `chat-item${chat.id === activeChatId ? ' active' : ''}`;
    el.dataset.chatId = chat.id;

    const initials = getInitials(chat.name);
    const time = formatTime(chat.lastMessageTime || chat.createdAt);
    const preview = chat.lastMessage || 'Sin mensajes';

    el.innerHTML = `
      <div class="chat-item-avatar">${initials}</div>
      <div class="chat-item-info">
        <div class="chat-item-top">
          <span class="chat-item-name">${escapeHtml(chat.name)}</span>
          <span class="chat-item-time">${time}</span>
        </div>
        <div class="chat-item-preview">${escapeHtml(preview)}</div>
      </div>
    `;

    el.addEventListener('click', () => selectChat(chat.id));
    chatListEl.appendChild(el);
  });
}

// ─── CHAT SELECTION ────────────────────────────────────────
async function selectChat(chatId) {
  activeChatId = chatId;
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;

  // Update header
  chatHeaderName.textContent = chat.name;
  chatHeaderPhone.textContent = chat.phone;

  // Show chat view
  emptyState.classList.add('hidden');
  chatView.classList.remove('hidden');

  // Mobile: hide sidebar
  const sidebar = $('#sidebar');
  sidebar.classList.add('hidden-mobile');

  // Load and render messages
  const messages = await loadMessages(chatId);
  renderMessages(messages);
  renderChatList();

  // Focus input
  messageInput.focus();
}

// ─── MESSAGE RENDERING ────────────────────────────────────
function renderMessages(messages) {
  messagesEl.innerHTML = '';

  if (messages.length === 0) {
    return;
  }

  let lastDate = '';

  messages.forEach(msg => {
    const msgDate = formatDate(msg.timestamp);
    if (msgDate !== lastDate) {
      lastDate = msgDate;
      const sep = document.createElement('div');
      sep.className = 'date-separator';
      sep.innerHTML = `<span class="date-separator-text">${msgDate}</span>`;
      messagesEl.appendChild(sep);
    }

    appendMessageBubble(msg.role, msg.content, msg.timestamp, false);
  });

  scrollToBottom();
}

function appendMessageBubble(role, content, timestamp, animate = true) {
  const div = document.createElement('div');
  div.className = `message ${role === 'user' ? 'user' : 'assistant'}`;
  if (!animate) div.style.animation = 'none';

  const time = formatTime(timestamp);

  div.innerHTML = `
    <div class="message-bubble">
      <span class="message-text">${escapeHtml(content)}</span>
      <span class="message-time">${time}</span>
    </div>
  `;

  messagesEl.appendChild(div);

  if (animate) {
    scrollToBottom();
  }
}

// ─── SEND MESSAGE ──────────────────────────────────────────
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || !activeChatId || isSending) return;

  isSending = true;

  // Add user bubble
  const now = new Date().toISOString();
  appendMessageBubble('user', text, now);

  // Clear input
  messageInput.value = '';
  messageInput.style.height = 'auto';
  btnSend.disabled = true;

  // Show typing indicator
  showTyping();

  // Update chat preview in sidebar
  updateChatPreview(activeChatId, text);

  try {
    // Artificial delay (1-3 seconds)
    const delay = 1000 + Math.random() * 2000;
    await new Promise(resolve => setTimeout(resolve, delay));

    // Get reply from API
    const reply = await sendChatMessage(activeChatId, text);

    // Hide typing
    hideTyping();

    // Add bot bubble
    const replyTime = new Date().toISOString();
    appendMessageBubble('assistant', reply, replyTime);

    // Update chat preview
    updateChatPreview(activeChatId, reply);
  } catch (err) {
    console.error('Error sending message:', err);
    hideTyping();
    appendMessageBubble('assistant', '⚠️ Error al procesar el mensaje. Por favor, intentá de nuevo.', new Date().toISOString());
  }

  isSending = false;
  messageInput.focus();
}

// ─── TYPING INDICATOR ─────────────────────────────────────
function showTyping() {
  typingIndicator.classList.remove('hidden');
  scrollToBottom();
}

function hideTyping() {
  typingIndicator.classList.add('hidden');
}

// ─── SCROLL ────────────────────────────────────────────────
function scrollToBottom() {
  requestAnimationFrame(() => {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  });
}

// ─── MODAL ─────────────────────────────────────────────────
function openModal() {
  inputName.value = '';
  inputPhone.value = '';
  modalOverlay.classList.remove('hidden');
  inputName.focus();
}

function closeModal() {
  modalOverlay.classList.add('hidden');
}

async function handleCreateChat() {
  const name = inputName.value.trim();
  const phone = inputPhone.value.trim();

  if (!name || !phone) {
    // Highlight missing fields
    if (!name) inputName.style.borderColor = '#ef5350';
    if (!phone) inputPhone.style.borderColor = '#ef5350';
    setTimeout(() => {
      inputName.style.borderColor = '';
      inputPhone.style.borderColor = '';
    }, 2000);
    return;
  }

  closeModal();

  try {
    // Create chat on backend
    const chat = await createChat(name, phone);
    chats.push(chat);
    renderChatList();

    // Select the new chat
    await selectChat(chat.id);

    // Get welcome message
    showTyping();
    const delay = 1500 + Math.random() * 1500;
    await new Promise(resolve => setTimeout(resolve, delay));

    const welcome = await getWelcomeMessage(chat.id);
    hideTyping();

    appendMessageBubble('assistant', welcome, new Date().toISOString());
    updateChatPreview(chat.id, welcome);
  } catch (err) {
    console.error('Error creating chat:', err);
  }
}

// ─── DELETE CHAT ───────────────────────────────────────────
async function handleDeleteChat() {
  if (!activeChatId) return;

  const chat = chats.find(c => c.id === activeChatId);
  if (!chat) return;

  if (!confirm(`¿Eliminar el chat con ${chat.name}?`)) return;

  try {
    await deleteChat(activeChatId);
    chats = chats.filter(c => c.id !== activeChatId);
    activeChatId = null;

    chatView.classList.add('hidden');
    emptyState.classList.remove('hidden');

    // Mobile: show sidebar
    const sidebar = $('#sidebar');
    sidebar.classList.remove('hidden-mobile');

    renderChatList();
  } catch (err) {
    console.error('Error deleting chat:', err);
  }
}

// ─── HELPERS ───────────────────────────────────────────────
function updateChatPreview(chatId, message) {
  const chat = chats.find(c => c.id === chatId);
  if (chat) {
    chat.lastMessage = message.substring(0, 60);
    chat.lastMessageTime = new Date().toISOString();
    renderChatList();
  }
}

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
}

function formatTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return 'Hoy';
  if (d.toDateString() === yesterday.toDateString()) return 'Ayer';
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

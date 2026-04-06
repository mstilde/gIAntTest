require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const Groq = require('groq-sdk');
const ConversationManager = require('./conversations');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Initialize conversation manager
const conversationManager = new ConversationManager();

// Load context
const CONTEXT_PATH = path.join(__dirname, 'context.json');

function loadContext() {
  try {
    const data = fs.readFileSync(CONTEXT_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error loading context:', err.message);
    return {};
  }
}

function saveContext(context) {
  fs.writeFileSync(CONTEXT_PATH, JSON.stringify(context, null, 2), 'utf-8');
}

// ─── CHAT ENDPOINTS ───────────────────────────────────────────────

// Send a message and get a reply
app.post('/api/chat', async (req, res) => {
  try {
    const { message, chatId } = req.body;

    if (!message || !chatId) {
      return res.status(400).json({ error: 'Se requiere message y chatId' });
    }

    const chat = conversationManager.getChat(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat no encontrado' });
    }

    // Add user message
    conversationManager.addMessage(chatId, 'user', message);

    // Load current context
    const context = loadContext();

    // Build messages for Groq
    const messages = conversationManager.getGroqMessages(chatId, context);

    // Call Groq API
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: messages,
      temperature: 0.7,
      max_tokens: 500,
      top_p: 0.9,
    });

    const reply = completion.choices[0]?.message?.content || 'Lo siento, no pude procesar tu consulta. ¿Podrías repetirla?';

    // Add assistant reply to conversation
    conversationManager.addMessage(chatId, 'assistant', reply);

    res.json({ reply });
  } catch (err) {
    console.error('Error in /api/chat:', err.message);
    res.status(500).json({
      error: 'Error al procesar el mensaje',
      details: err.message
    });
  }
});

// Get welcome message for a new chat
app.post('/api/chat/welcome', async (req, res) => {
  try {
    const { chatId } = req.body;

    if (!chatId) {
      return res.status(400).json({ error: 'Se requiere chatId' });
    }

    const chat = conversationManager.getChat(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat no encontrado' });
    }

    const context = loadContext();
    const clinicName = context.clinica?.nombre || 'nuestra clínica';

    // Generate welcome message via LLM
    const messages = [
      {
        role: 'system',
        content: conversationManager.buildSystemPrompt(context)
      },
      {
        role: 'user',
        content: 'El usuario acaba de iniciar una conversación por primera vez. Enviale un saludo de bienvenida breve, cálido y profesional. Presentate como recepcionista virtual, mencioná el nombre de la clínica y preguntá en qué podés ayudarlo/a. Máximo 3 líneas.'
      }
    ];

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: messages,
      temperature: 0.8,
      max_tokens: 200,
    });

    const welcomeMessage = completion.choices[0]?.message?.content ||
      `¡Hola! 👋 Bienvenido/a a ${clinicName}. Soy tu asistente virtual. ¿En qué puedo ayudarte hoy?`;

    // Add to conversation history
    conversationManager.addMessage(chatId, 'assistant', welcomeMessage);

    res.json({ reply: welcomeMessage });
  } catch (err) {
    console.error('Error in /api/chat/welcome:', err.message);
    // Fallback welcome message
    const context = loadContext();
    const fallback = `¡Hola! 👋 Bienvenido/a a ${context.clinica?.nombre || 'nuestra clínica'}. Soy tu asistente virtual. ¿En qué puedo ayudarte hoy?`;
    res.json({ reply: fallback });
  }
});

// ─── CHATS MANAGEMENT ENDPOINTS ───────────────────────────────────

// List all chats
app.get('/api/chats', (req, res) => {
  const chats = conversationManager.getAllChats();
  res.json({ chats });
});

// Create a new chat
app.post('/api/chats', (req, res) => {
  const { phone, name } = req.body;

  if (!phone || !name) {
    return res.status(400).json({ error: 'Se requiere phone y name' });
  }

  const chat = conversationManager.createChat(phone, name);
  res.json({ chat });
});

// Delete a chat
app.delete('/api/chats/:id', (req, res) => {
  const { id } = req.params;
  const deleted = conversationManager.deleteChat(id);

  if (!deleted) {
    return res.status(404).json({ error: 'Chat no encontrado' });
  }

  res.json({ success: true });
});

// Get all messages for a chat
app.get('/api/chats/:id/messages', (req, res) => {
  const { id } = req.params;
  const messages = conversationManager.getMessages(id);
  res.json({ messages });
});

// ─── CONTEXT ENDPOINTS ────────────────────────────────────────────

// Get current context
app.get('/api/context', (req, res) => {
  const context = loadContext();
  res.json(context);
});

// Update full context
app.post('/api/context', (req, res) => {
  try {
    const context = req.body;
    saveContext(context);
    res.json({ success: true, message: 'Contexto actualizado correctamente' });
  } catch (err) {
    console.error('Error saving context:', err.message);
    res.status(500).json({ error: 'Error al guardar el contexto' });
  }
});

// ─── SERVE FRONTEND ───────────────────────────────────────────────

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/context', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'context.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🏥 Clínica Estética Chatbot Demo`);
  console.log(`   Server running on http://localhost:${PORT}`);
  console.log(`   Context editor: http://localhost:${PORT}/context`);
  console.log(`   Model: llama-3.1-8b-instant (Groq)\n`);
});

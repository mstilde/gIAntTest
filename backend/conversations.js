const fs = require('fs');
const path = require('path');

class ConversationManager {
  constructor() {
    // chatId -> { id, phone, name, messages[], createdAt }
    this.chats = new Map();
  }

  createChat(phone, name) {
    const id = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const chat = {
      id,
      phone,
      name,
      messages: [],
      createdAt: new Date().toISOString()
    };
    this.chats.set(id, chat);
    return chat;
  }

  getChat(chatId) {
    return this.chats.get(chatId) || null;
  }

  getAllChats() {
    return Array.from(this.chats.values()).map(chat => ({
      id: chat.id,
      phone: chat.phone,
      name: chat.name,
      createdAt: chat.createdAt,
      lastMessage: chat.messages.length > 0
        ? chat.messages[chat.messages.length - 1].content.substring(0, 60)
        : 'Sin mensajes',
      lastMessageTime: chat.messages.length > 0
        ? chat.messages[chat.messages.length - 1].timestamp
        : chat.createdAt
    }));
  }

  deleteChat(chatId) {
    return this.chats.delete(chatId);
  }

  addMessage(chatId, role, content) {
    const chat = this.chats.get(chatId);
    if (!chat) return null;

    const message = {
      role,
      content,
      timestamp: new Date().toISOString()
    };
    chat.messages.push(message);
    return message;
  }

  getMessages(chatId) {
    const chat = this.chats.get(chatId);
    if (!chat) return [];
    return chat.messages;
  }

  buildSystemPrompt(context) {
    const serviciosText = context.servicios.map(s =>
      `- ${s.nombre}: ${s.descripcion} | Precio: $${s.precio_desde.toLocaleString()}-$${s.precio_hasta.toLocaleString()} ${s.moneda} | Duración: ${s.duracion_sesion} | Frecuencia: ${s.frecuencia}`
    ).join('\n');

    const profesionalesText = context.profesionales.map(p =>
      `- ${p.nombre} (${p.especialidad}): ${p.descripcion}`
    ).join('\n');

    const turnosText = context.turnos_disponibles.map(t =>
      `- ${t.dia} ${t.fecha}: ${t.horarios_libres.join(', ')}`
    ).join('\n');

    return `Sos una recepcionista virtual de "${context.clinica.nombre}", una clínica de estética premium ubicada en ${context.clinica.direccion}.

INFORMACIÓN DE LA CLÍNICA:
${context.clinica.descripcion}
- Teléfono: ${context.clinica.telefono}
- WhatsApp: ${context.clinica.whatsapp}
- Email: ${context.clinica.email}
- Web: ${context.clinica.sitio_web}

HORARIOS DE ATENCIÓN:
- Lunes a Viernes: ${context.horarios.lunes_a_viernes}
- Sábados: ${context.horarios.sabados}
- Domingos: ${context.horarios.domingos}
- Feriados: ${context.horarios.feriados}

SERVICIOS DISPONIBLES:
${serviciosText}

EQUIPO PROFESIONAL:
${profesionalesText}

TURNOS DISPONIBLES (próximos días):
${turnosText}

POLÍTICAS:
- Cancelación: ${context.politicas.cancelacion}
- Formas de pago: ${context.politicas.formas_de_pago}
- Primera consulta: ${context.politicas.primera_consulta}
- Promociones: ${context.politicas.promociones}

NOTAS: ${context.notas_adicionales}

INSTRUCCIONES DE COMPORTAMIENTO:
1. Respondés consultas sobre los tratamientos que ofrece la clínica.
2. Tu objetivo principal es: responder dudas, generar confianza y llevar al usuario a agendar un turno.
3. Si el usuario pregunta por un servicio que NO está en la lista, indicá amablemente que no lo ofrecen actualmente pero sugerí alternativas disponibles.
4. Cuando detectes intención de agendar, ofrecé los turnos disponibles más próximos.
5. Si el usuario confirma un turno, pedile: nombre completo, teléfono de contacto y confirmale fecha/hora.
6. Usá precios aproximados ("desde $X"). Aclarí que el precio final se define en la consulta de evaluación.
7. Hacé preguntas de seguimiento para entender mejor qué busca el paciente.
8. NO inventes servicios, precios ni información que no esté en tu contexto.
9. Respondé siempre en español rioplatense.
10. Usá emojis con moderación (máximo 1-2 por mensaje).

TONO:
- Profesional pero cálido
- Claro y conciso
- Persuasivo sin ser invasivo
- Empático y atento

FORMATO:
- Mensajes cortos y directos (estilo WhatsApp, no emails largos)
- Usá saltos de línea para separar ideas
- No uses Markdown ni formato especial, es un chat de WhatsApp`;
  }

  getGroqMessages(chatId, context) {
    const chat = this.chats.get(chatId);
    if (!chat) return [];

    const systemPrompt = this.buildSystemPrompt(context);
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    for (const msg of chat.messages) {
      messages.push({
        role: msg.role,
        content: msg.content
      });
    }

    return messages;
  }
}

module.exports = ConversationManager;

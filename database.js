const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class TicketDatabase {
  constructor() {
    const dbPath = path.join(__dirname, 'tickets.db');
    this.db = new Database(dbPath);
    this.initDatabase();
  }

  initDatabase() {
    // Создаём таблицу для тикетов
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        closed_at DATETIME,
        status TEXT DEFAULT 'open'
      )
    `);

    // Создаём таблицу для сообщений
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        content TEXT NOT NULL,
        is_support BOOLEAN DEFAULT 0,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id) REFERENCES tickets(ticket_id)
      )
    `);

    // Создаём индексы для быстрого поиска
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tickets_channel ON tickets(channel_id);
      CREATE INDEX IF NOT EXISTS idx_messages_ticket ON messages(ticket_id);
    `);

    console.log('✅ База данных инициализирована');
  }

  // Создать новый тикет
  createTicket(ticketId, channelId, userId, username) {
    const stmt = this.db.prepare(`
      INSERT INTO tickets (ticket_id, channel_id, user_id, username)
      VALUES (?, ?, ?, ?)
    `);
    
    try {
      stmt.run(ticketId, channelId, userId, username);
      console.log(`📝 Создан тикет: ${ticketId} для пользователя ${username}`);
      return true;
    } catch (error) {
      console.error('Ошибка создания тикета:', error);
      return false;
    }
  }

  // Сохранить сообщение
  saveMessage(ticketId, messageId, authorId, authorName, content, isSupport = false) {
    const stmt = this.db.prepare(`
      INSERT INTO messages (ticket_id, message_id, author_id, author_name, content, is_support)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    try {
      stmt.run(ticketId, messageId, authorId, authorName, content, isSupport ? 1 : 0);
      return true;
    } catch (error) {
      console.error('Ошибка сохранения сообщения:', error);
      return false;
    }
  }

  // Закрыть тикет
  closeTicket(ticketId) {
    const stmt = this.db.prepare(`
      UPDATE tickets
      SET status = 'closed', closed_at = CURRENT_TIMESTAMP
      WHERE ticket_id = ?
    `);
    
    stmt.run(ticketId);
    console.log(`✅ Тикет ${ticketId} закрыт`);
  }

  // Получить все сообщения тикета
  getTicketMessages(ticketId) {
    const stmt = this.db.prepare(`
      SELECT * FROM messages
      WHERE ticket_id = ?
      ORDER BY timestamp ASC
    `);
    
    return stmt.all(ticketId);
  }

  // Получить статистику
  getStats() {
    const totalTickets = this.db.prepare('SELECT COUNT(*) as count FROM tickets').get();
    const openTickets = this.db.prepare('SELECT COUNT(*) as count FROM tickets WHERE status = "open"').get();
    const closedTickets = this.db.prepare('SELECT COUNT(*) as count FROM tickets WHERE status = "closed"').get();
    const totalMessages = this.db.prepare('SELECT COUNT(*) as count FROM messages').get();
    
    return {
      total: totalTickets.count,
      open: openTickets.count,
      closed: closedTickets.count,
      messages: totalMessages.count
    };
  }

  // Экспорт данных для обучения Claude
  exportTrainingData() {
    const tickets = this.db.prepare(`
      SELECT t.ticket_id, t.username, t.created_at, t.closed_at,
             GROUP_CONCAT(
               json_object(
                 'author', m.author_name,
                 'content', m.content,
                 'is_support', m.is_support,
                 'timestamp', m.timestamp
               ), '|||'
             ) as messages
      FROM tickets t
      LEFT JOIN messages m ON t.ticket_id = m.ticket_id
      WHERE t.status = 'closed'
      GROUP BY t.ticket_id
    `).all();

    // Сохраняем в JSON файл
    const exportPath = path.join(__dirname, 'logs', `training_export_${Date.now()}.json`);
    const formattedData = tickets.map(ticket => ({
      ticket_id: ticket.ticket_id,
      username: ticket.username,
      created_at: ticket.created_at,
      closed_at: ticket.closed_at,
      conversation: ticket.messages ? ticket.messages.split('|||').map(m => JSON.parse(m)) : []
    }));

    fs.writeFileSync(exportPath, JSON.stringify(formattedData, null, 2));
    console.log(`📊 Данные экспортированы: ${exportPath}`);
    return exportPath;
  }
}

module.exports = TicketDatabase;

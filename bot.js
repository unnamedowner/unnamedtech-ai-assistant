const { Client, GatewayIntentBits, Events } = require('discord.js');
const Anthropic = require('@anthropic-ai/sdk');
const TicketDatabase = require('./database');
require('dotenv').config();

// Инициализация
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

const db = new TicketDatabase();

// Конфигурация с поддержкой нескольких категорий и ролей
const config = {
  ticketCategoryIds: process.env.TICKET_CATEGORY_ID 
    ? process.env.TICKET_CATEGORY_ID.split(',').map(id => id.trim())
    : [],
  supportRoleIds: process.env.SUPPORT_ROLE_ID 
    ? process.env.SUPPORT_ROLE_ID.split(',').map(id => id.trim())
    : [],
  botMode: process.env.BOT_MODE || 'learning',
  autoRespond: process.env.AUTO_RESPOND === 'true'
};

// Кэш активных тикетов
const activeTickets = new Map();

// Функция для определения является ли пользователь саппортом
function isSupport(member) {
  if (!member || config.supportRoleIds.length === 0) return false;
  // Проверяем есть ли у пользователя хотя бы одна из ролей саппорта
  return config.supportRoleIds.some(roleId => member.roles.cache.has(roleId));
}

// Функция для проверки является ли канал тикетом
function isTicketChannel(channel) {
  if (!channel.parentId) return false;
  return config.ticketCategoryIds.includes(channel.parentId);
}

// Функция для извлечения ID тикета из названия канала
function getTicketId(channelName) {
  const match = channelName.match(/ticket-(\d+)/);
  return match ? match[1] : null;
}

// Бот готов
client.once(Events.ClientReady, () => {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   🤖 UnnamedTech Support Bot Ready    ║');
  console.log('╚════════════════════════════════════════╝');
  console.log(`📝 Режим: ${config.botMode.toUpperCase()}`);
  console.log(`🤖 Автоответ: ${config.autoRespond ? 'Включён' : 'Выключен'}`);
  console.log(`👤 Бот: ${client.user.tag}`);
  console.log(`\n📁 Категорий тикетов: ${config.ticketCategoryIds.length}`);
  console.log(`🛡️  Ролей саппорта: ${config.supportRoleIds.length}`);
  
  const stats = db.getStats();
  console.log('\n📊 Статистика базы данных:');
  console.log(`   Всего тикетов: ${stats.total}`);
  console.log(`   Открытых: ${stats.open}`);
  console.log(`   Закрытых: ${stats.closed}`);
  console.log(`   Сообщений: ${stats.messages}`);
  console.log('\n🔄 Слушаю тикеты...\n');
});

// Создание нового тикета
client.on(Events.ChannelCreate, async (channel) => {
  // Проверяем что канал в одной из категорий тикетов
  if (!isTicketChannel(channel)) return;
  
  const ticketId = getTicketId(channel.name);
  if (!ticketId) return;

  // Получаем создателя тикета (первое сообщение)
  setTimeout(async () => {
    const messages = await channel.messages.fetch({ limit: 10 });
    const firstMessage = messages.last();
    
    if (firstMessage) {
      const userId = firstMessage.author.id;
      const username = firstMessage.author.username;
      
      db.createTicket(ticketId, channel.id, userId, username);
      activeTickets.set(channel.id, {
        ticketId,
        userId,
        username,
        messages: []
      });
      
      console.log(`🎫 Новый тикет создан: ticket-${ticketId} (${username})`);
    }
  }, 2000);
});

// Обработка сообщений
client.on(Events.MessageCreate, async (message) => {
  // Игнорируем сообщения бота
  if (message.author.bot) return;
  
  // Проверяем что сообщение в одном из каналов тикетов
  if (!isTicketChannel(message.channel)) return;
  
  const ticketId = getTicketId(message.channel.name);
  if (!ticketId) return;

  // Определяем является ли автор саппортом
  const member = message.member;
  const isSupportMessage = isSupport(member);
  
  // Сохраняем сообщение в БД
  db.saveMessage(
    ticketId,
    message.id,
    message.author.id,
    message.author.username,
    message.content,
    isSupportMessage
  );

  // Добавляем в кэш
  if (!activeTickets.has(message.channel.id)) {
    activeTickets.set(message.channel.id, {
      ticketId,
      userId: message.author.id,
      username: message.author.username,
      messages: []
    });
  }
  
  const ticket = activeTickets.get(message.channel.id);
  ticket.messages.push({
    author: message.author.username,
    content: message.content,
    isSupport: isSupportMessage,
    timestamp: new Date()
  });

  // Логирование
  const prefix = isSupportMessage ? '🛡️ [SUPPORT]' : '👤 [USER]';
  console.log(`${prefix} ticket-${ticketId} | ${message.author.username}: ${message.content.substring(0, 50)}${message.content.length > 50 ? '...' : ''}`);

  // В режиме обучения только наблюдаем
  if (config.botMode === 'learning') {
    return;
  }

  // TODO: В будущем здесь будет автоответ через Claude API
  if (config.autoRespond && !isSupportMessage) {
    // Здесь будет логика автоответа
    console.log('🤔 Анализирую сообщение для автоответа...');
  }
});

// Закрытие тикета
client.on(Events.ChannelDelete, async (channel) => {
  if (!isTicketChannel(channel)) return;
  
  const ticketId = getTicketId(channel.name);
  if (!ticketId) return;

  db.closeTicket(ticketId);
  activeTickets.delete(channel.id);
  
  console.log(`✅ Тикет закрыт: ticket-${ticketId}`);
});

// Команды для управления (через DM с владельцем бота)
client.on(Events.MessageCreate, async (message) => {
  // Только в личных сообщениях
  if (message.channel.type !== 1) return;
  if (message.author.bot) return;

  const content = message.content.toLowerCase();

  // Статистика
  if (content === '!stats') {
    const stats = db.getStats();
    await message.reply(
      `📊 **Статистика бота**\n\n` +
      `🎫 Всего тикетов: ${stats.total}\n` +
      `🟢 Открытых: ${stats.open}\n` +
      `🔴 Закрытых: ${stats.closed}\n` +
      `💬 Сообщений: ${stats.messages}\n` +
      `🤖 Режим: ${config.botMode}\n` +
      `⚡ Автоответ: ${config.autoRespond ? 'Включён' : 'Выключен'}`
    );
  }

  // Экспорт данных для обучения
  if (content === '!export') {
    await message.reply('📤 Экспортирую данные...');
    const filePath = db.exportTrainingData();
    await message.reply({
      content: '✅ Данные экспортированы!',
      files: [filePath]
    });
  }

  // Помощь
  if (content === '!help') {
    await message.reply(
      `🤖 **Команды бота**\n\n` +
      `\`!stats\` - Показать статистику\n` +
      `\`!export\` - Экспортировать данные для обучения\n` +
      `\`!help\` - Показать эту справку`
    );
  }
});

// Обработка ошибок
client.on(Events.Error, error => {
  console.error('❌ Discord клиент ошибка:', error);
});

process.on('unhandledRejection', error => {
  console.error('❌ Необработанная ошибка:', error);
});

// Запуск бота
client.login(process.env.DISCORD_TOKEN)
  .catch(error => {
    console.error('❌ Не удалось запустить бота:', error);
    process.exit(1);
  });

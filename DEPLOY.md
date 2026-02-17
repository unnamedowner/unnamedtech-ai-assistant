# 🚀 Инструкции по деплою

## 📋 Подготовка

Перед деплоем убедитесь что у вас есть:
- ✅ Discord Bot Token
- ✅ Anthropic API Key
- ✅ ID категорий тикетов
- ✅ ID ролей саппорта

---

## 🟢 Railway.app (РЕКОМЕНДУЕТСЯ)

### Преимущества:
- 500 часов бесплатно в месяц
- Автоматическая настройка
- Простой интерфейс

### Инструкция:

1. **Зайдите на https://railway.app**
2. **Sign Up** через GitHub
3. **New Project** → **Deploy from GitHub repo**
   - Или **Empty Project** → **Deploy from local files**
4. **Загрузите все файлы** из папки `discord-support-bot`
5. **Добавьте переменные окружения** (Settings → Variables):
   ```
   DISCORD_TOKEN=ваш_токен
   ANTHROPIC_API_KEY=ваш_ключ
   TICKET_CATEGORY_ID=id1,id2,id3
   SUPPORT_ROLE_ID=id1,id2,id3
   BOT_MODE=learning
   AUTO_RESPOND=false
   ```
6. **Deploy** - Railway автоматически запустит бота!

---

## 🔵 Render.com

### Инструкция:

1. **Зайдите на https://render.com**
2. **Sign Up** через GitHub
3. **New** → **Background Worker**
4. **Connect repository** или загрузите файлы
5. **Настройки:**
   - **Name:** unnamed-support-bot
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node bot.js`
6. **Добавьте переменные окружения** (Environment)
7. **Create Background Worker**

---

## 🟣 Heroku

### Инструкция:

1. **Установите Heroku CLI:** https://devcenter.heroku.com/articles/heroku-cli
2. **В терминале:**
   ```bash
   heroku login
   heroku create unnamed-support-bot
   git init
   git add .
   git commit -m "Initial commit"
   git push heroku main
   ```
3. **Установите переменные:**
   ```bash
   heroku config:set DISCORD_TOKEN=ваш_токен
   heroku config:set ANTHROPIC_API_KEY=ваш_ключ
   heroku config:set TICKET_CATEGORY_ID=...
   heroku config:set SUPPORT_ROLE_ID=...
   heroku config:set BOT_MODE=learning
   heroku config:set AUTO_RESPOND=false
   ```
4. **Запустите worker:**
   ```bash
   heroku ps:scale worker=1
   ```

---

## 💻 VPS (Ubuntu/Debian)

### Инструкция:

1. **Подключитесь к VPS по SSH**

2. **Установите Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Загрузите файлы:**
   ```bash
   cd ~
   mkdir discord-support-bot
   cd discord-support-bot
   # Загрузите все файлы через SFTP или git
   ```

4. **Создайте .env файл:**
   ```bash
   nano .env
   # Вставьте ваши токены и ID
   # Ctrl+X, Y, Enter для сохранения
   ```

5. **Установите зависимости:**
   ```bash
   npm install
   ```

6. **Запустите бота:**
   ```bash
   node bot.js
   ```

7. **Для постоянной работы используйте PM2:**
   ```bash
   sudo npm install -g pm2
   pm2 start bot.js --name unnamed-bot
   pm2 save
   pm2 startup
   ```

---

## 🐳 Docker (Продвинутый)

### Инструкция:

1. **Создайте Dockerfile:**
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install
   COPY . .
   CMD ["node", "bot.js"]
   ```

2. **Соберите образ:**
   ```bash
   docker build -t unnamed-bot .
   ```

3. **Запустите контейнер:**
   ```bash
   docker run -d \
     --name unnamed-bot \
     --env-file .env \
     --restart unless-stopped \
     unnamed-bot
   ```

---

## 📊 Проверка работы

После деплоя проверьте логи:

**Railway:** Logs в интерфейсе  
**Render:** Logs tab  
**Heroku:** `heroku logs --tail`  
**VPS:** `pm2 logs` или `cat nohup.out`  

Вы должны увидеть:
```
╔════════════════════════════════════════╗
║   🤖 UnnamedTech Support Bot Ready    ║
╚════════════════════════════════════════╝
📝 Режим: LEARNING
🤖 Автоответ: Выключен
...
🔄 Слушаю тикеты...
```

---

## ❓ Проблемы?

**Бот не запускается:**
- Проверьте логи на наличие ошибок
- Убедитесь что все токены правильные
- Проверьте что Node.js версии 18+

**"Cannot find module":**
- Выполните `npm install` снова

**База данных не создаётся:**
- Проверьте права на запись в папку
- На некоторых хостингах нужно использовать `/tmp`

---

## 💡 Рекомендации

- **Для начала:** Railway.app (проще всего)
- **Для надёжности:** VPS с PM2
- **Для масштабирования:** Docker + Kubernetes

Удачи! 🚀

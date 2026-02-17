FROM node:18-alpine

# Установка зависимостей для better-sqlite3
RUN apk add --no-cache python3 make g++

# Рабочая директория
WORKDIR /app

# Копируем package.json и устанавливаем зависимости
COPY package*.json ./
RUN npm install --production

# Копируем остальные файлы
COPY . .

# Создаём папки для данных
RUN mkdir -p logs

# Запуск бота
CMD ["node", "bot.js"]

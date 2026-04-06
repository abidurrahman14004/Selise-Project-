FROM node:20-slim
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /app
COPY package*.json ./
RUN npm install --prefer-offline || npm install
COPY . .
RUN npx prisma generate
EXPOSE 4000
CMD ["node", "src/server.js"]

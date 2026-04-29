FROM node:20-bookworm-slim

# Install sqlite3 dependencies (python3, make, g++)
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy application files
COPY . .

# Build Vite React frontend
RUN npm run build

# Expose the standard port
EXPOSE 3000

# Run in production mode
CMD ["npm", "run", "start"]

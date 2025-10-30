# Use official Node.js 20 image
FROM node:20

# Set working directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

# Install all dependencies (include dev for build)
RUN npm install

# Copy the entire source code
COPY . .

# Copy production env file to .env
COPY .env.production .env

# Build the TypeScript code into JavaScript
RUN npm run build

# Expose service port
EXPOSE ${PORT}

# Start the service
CMD ["npm", "start"]

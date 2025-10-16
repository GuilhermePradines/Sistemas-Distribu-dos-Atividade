FROM node:18
WORKDIR /app
COPY app.js .
RUN npm install express prom-client axios
CMD ["node", "app.js"]

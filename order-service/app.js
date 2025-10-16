const express = require('express');
const client = require('prom-client');
const axios = require('axios');
const app = express();
const register = new client.Registry();

client.collectDefaultMetrics({ register });

const requestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duração das requisições HTTP',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 1.5, 10]
});
register.registerMetric(requestDuration);

const errorCounter = new client.Counter({
  name: 'http_errors_total',
  help: 'Número total de erros HTTP',
  labelNames: ['route']
});
register.registerMetric(errorCounter);

app.get('/orders', async (req, res) => {
  const end = requestDuration.startTimer();
  try {
    const { data: users } = await axios.get('http://user-service:8081/users');
    const order = {
      id: Math.floor(Math.random() * 1000),
      user: users[Math.floor(Math.random() * users.length)],
      total: (Math.random() * 500).toFixed(2)
    };
    res.json(order);
  } catch (err) {
    errorCounter.inc({ route: '/orders' });
    res.status(500).send('Erro ao gerar pedido');
  } finally {
    end({ route: '/orders', method: req.method, status_code: res.statusCode });
  }
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(8082, () => console.log('Order Service rodando na porta 8082'));

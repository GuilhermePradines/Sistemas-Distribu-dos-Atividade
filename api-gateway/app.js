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

app.get('/gateway/users', async (req, res) => {
  const end = requestDuration.startTimer();
  try {
    const { data } = await axios.get('http://user-service:8081/users');
    res.json(data);
  } catch (error) {
    res.status(500).send('Erro ao acessar user-service');
  } finally {
    end({ route: '/gateway/users', method: req.method, status_code: res.statusCode });
  }
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(8080, () => console.log('API Gateway rodando na porta 8080'));

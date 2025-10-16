const express = require('express');
const client = require('prom-client');
const app = express();
const register = new client.Registry();

client.collectDefaultMetrics({ register });

const requestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duração das requisições HTTP',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 1.5, 10]
});

const errorCounter = new client.Counter({
  name: 'http_errors_total',
  help: 'Número total de erros HTTP',
  labelNames: ['route']
});

register.registerMetric(requestDuration);
register.registerMetric(errorCounter);

app.get('/users', async (req, res) => {
  const end = requestDuration.startTimer();
  try {
    if (Math.random() < 0.2) {
      errorCounter.inc({ route: '/users' });
      throw new Error('Erro simulado');
    }
    await new Promise(r => setTimeout(r, Math.random() * 500));
    res.json([{ id: 1, name: "Alice" }, { id: 2, name: "Bob" }]);
  } catch (err) {
    res.status(500).send('Erro interno');
  } finally {
    end({ route: '/users', method: req.method, status_code: res.statusCode });
  }
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(8081, () => console.log('User Service rodando na porta 8081'));

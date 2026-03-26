import 'dotenv/config';
import express from 'express';
import { healthRouter } from './routes/health.js';
import { workoutsRouter } from './routes/workouts.js';
import { motionsRouter } from './routes/motions.js';
import { nutritionRouter } from './routes/nutrition.js';
import { authRouter } from './routes/auth.js';
import { trainingRouter } from './routes/training.js';
import { adminRouter } from './routes/admin.js';

const app = express();

app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

app.use((req, res, next) => {
  const origin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  res.header('Access-Control-Allow-Origin', origin);
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use('/api', healthRouter);
app.use('/api', workoutsRouter);
app.use('/api', motionsRouter);
app.use('/api', nutritionRouter);
app.use('/api', authRouter);
app.use('/api', trainingRouter);
app.use('/api', adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'not_found' });
});

app.use((err, _req, res, next) => {
  void next;
  const message = err?.message || 'internal_error';
  res.status(500).json({ error: 'internal_error', message });
});

const port = parseInt(process.env.PORT || '3001', 10);
app.listen(port, () => {
  process.stdout.write(`api listening on ${port}\n`);
});

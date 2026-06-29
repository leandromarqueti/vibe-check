import Fastify from 'fastify';
import { feedbackController } from './controllers/feedback.controller.js';
import { initializeDatabase } from './database/connection.js';

const app = Fastify({
  logger: true,
  // Não registramos plugins que capturem IP/headers para garantir anonimato
});

// Registrar rota de feedbacks
app.post('/feedbacks', feedbackController.create);

// Health check endpoint
app.get('/health', async () => {
  return { status: 'ok' };
});

const start = async () => {
  try {
    // Initialize database before starting server
    initializeDatabase();
    
    const port = Number(process.env.PORT) || 3000;
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 VibeCheck API running at http://localhost:${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();

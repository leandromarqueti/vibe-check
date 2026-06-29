import type { FastifyRequest, FastifyReply } from 'fastify';
import { feedbackService, ValidationError } from '../services/feedback.service.js';
import type { CreateFeedbackDTO } from '../types/feedback.js';

export const feedbackController = {
  async create(
    request: FastifyRequest<{ Body: CreateFeedbackDTO }>,
    reply: FastifyReply
  ) {
    try {
      const { content } = request.body || {};
      
      const feedback = feedbackService.create({ content });
      
      return reply.status(201).send(feedback);
    } catch (error) {
      if (error instanceof ValidationError) {
        return reply.status(400).send({ error: error.message });
      }
      
      // Unexpected error
      request.log.error(error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  },
};

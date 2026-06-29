import { v4 as uuidv4 } from 'uuid';
import type { Feedback, CreateFeedbackDTO, Sentiment } from '../types/feedback.js';
import { feedbackRepository } from '../repositories/feedback.repository.js';

// Validation constants
const MIN_CONTENT_LENGTH = 10;
const MAX_CONTENT_LENGTH = 500;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function analyzeSentiment(text: string): Sentiment {
  const lower = text.toLowerCase();
  
  // Check for positive words
  if (/ótimo|bom|excelente/.test(lower)) {
    return 'POSITIVE';
  }
  
  // Check for negative words
  if (/ruim|lento|erro/.test(lower)) {
    return 'NEGATIVE';
  }
  
  return 'NEUTRAL';
}

function validateContent(content: string): void {
  if (!content || typeof content !== 'string') {
    throw new ValidationError('Content is required');
  }
  
  const trimmedLength = content.trim().length;
  
  if (trimmedLength < MIN_CONTENT_LENGTH || trimmedLength > MAX_CONTENT_LENGTH) {
    throw new ValidationError(
      `Feedback must be between ${MIN_CONTENT_LENGTH} and ${MAX_CONTENT_LENGTH} characters`
    );
  }
}

export const feedbackService = {
  create(dto: CreateFeedbackDTO): Feedback {
    validateContent(dto.content);
    
    const feedback: Feedback = {
      id: uuidv4(),
      content: dto.content.trim(),
      sentiment: analyzeSentiment(dto.content),
      createdAt: new Date().toISOString(),
    };
    
    feedbackRepository.create(feedback);
    
    return feedback;
  },
  
  // Helper method for testing - returns all feedbacks
  getAll(): Feedback[] {
    return feedbackRepository.findAll();
  },
};

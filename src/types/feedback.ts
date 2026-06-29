export type Sentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

export interface Feedback {
  id: string;
  content: string;
  sentiment: Sentiment;
  createdAt: string;
}

export interface CreateFeedbackDTO {
  content: string;
}

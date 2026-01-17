import { createApiHandler } from 'genkit/next';
import { ai } from '@/ai/genkit';

export const { GET, POST } = createApiHandler({
  ai,
});

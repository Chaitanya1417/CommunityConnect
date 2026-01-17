'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const AutoCategorizeInputSchema = z.object({
  requestText: z.string().describe("The user's request for assistance, including title and description."),
});

const AutoCategorizeOutputSchema = z.object({
  category: z.enum(['food', 'blood', 'volunteers', 'other']).describe('The suggested category for the request.'),
  confidence: z.number().min(0).max(1).describe('A confidence score between 0 and 1 for the suggested category.'),
});

export type AutoCategorizeRequestInput = z.infer<typeof AutoCategorizeInputSchema>;
export type AutoCategorizeRequestOutput = z.infer<typeof AutoCategorizeOutputSchema>;

const categorizationPrompt = ai.definePrompt({
    name: 'categorizationPrompt',
    input: { schema: AutoCategorizeInputSchema },
    output: { schema: AutoCategorizeOutputSchema },
    prompt: `Analyze the following help request and categorize it.

    Available Categories:
    - food: Requests for meals, groceries, or food bank donations.
    - blood: Requests for blood donations.
    - volunteers: Requests for people to help with a task or event.
    - other: Any other type of request.

    Request Details:
    {{{requestText}}}

    Respond ONLY with a valid JSON object matching the format:
    {
        "category": "...", // one of 'food', 'blood', 'volunteers', 'other'
        "confidence": ...  // a number between 0.0 and 1.0
    }
    `,
});

const autoCategorizeFlow = ai.defineFlow(
  {
    name: 'autoCategorizeFlow',
    inputSchema: AutoCategorizeInputSchema,
    outputSchema: AutoCategorizeOutputSchema,
  },
  async (input) => {
    // The `output: { schema: ... }` in definePrompt handles JSON parsing.
    // If the model's output doesn't match the schema, genkit will throw an error.
    const { output } = await categorizationPrompt(input);
    
    // If output is null, it means parsing failed or the model returned nothing.
    // Throw an error to be caught by the calling function.
    if (!output) {
      throw new Error("The AI model failed to produce a valid categorization.");
    }

    return output;
  }
);

export async function autoCategorizeRequest(
  input: AutoCategorizeRequestInput
): Promise<AutoCategorizeRequestOutput> {
    return await autoCategorizeFlow(input);
}

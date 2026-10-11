import { ruleBasedSupport } from './support-rules';
import { z } from 'zod';
import { products, type Product } from './catalog';

export const supportChatSchema = z
  .object({
    language: z.enum(['en', 'ar']).optional(),
    messages: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(1500),
          })
          .strict(),
      )
      .min(1)
      .max(12),
  })
  .strict()
  .refine((body) => body.messages.at(-1)?.role === 'user', 'End with your question.');

// Paid AI is deliberately disabled. Public support uses the local rule-based helper.
export function supportConfigured(_env: Record<string, string | undefined> = process.env) {
  return false;
}

export async function answerSupport(
  messages: z.infer<typeof supportChatSchema>['messages'],
  _env: Record<string, string | undefined> = process.env,
  _transport: typeof fetch = fetch,
  catalogue: Product[] = products,
) {
  const question = messages.at(-1)?.content || '';
  return ruleBasedSupport(question, /[\u0600-\u06FF]/.test(question), catalogue);
}

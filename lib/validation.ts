import { z } from 'zod';
import { products } from './catalog';
export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().max(64),
        quantity: z.number().int().min(1).max(10),
        freeProductId: z.string().max(64).optional(),
      }),
    )
    .min(1)
    .max(products.length),
  customer: z
    .object({
      name: z.string().trim().min(3).max(100),
      email: z.email().max(150),
      phone: z
        .string()
        .trim()
        .regex(/^(?:0|\+?20)1[0125]\d{8}$/, 'Enter a valid Egyptian mobile number.'),
      city: z.enum(['Cairo', 'Giza', 'Alexandria', 'Other governorate']),
      address: z.string().trim().min(10).max(400),
      governorate: z.string().trim().max(80).optional(),
      notes: z.string().trim().max(400).optional(),
      gift: z.string().trim().max(240).optional(),
    })
    .refine((c) => c.city !== 'Other governorate' || !!c.governorate?.trim(), {
      message: 'Enter your governorate.',
      path: ['governorate'],
    }),
  payment: z.enum(['cod', 'card', 'wallet']),
  idempotencyKey: z.uuid(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

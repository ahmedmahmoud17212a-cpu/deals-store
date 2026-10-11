import { z } from 'zod';
import { products, type Product } from './catalog';
export const checkoutSchemaFor = (list: Product[]) =>
  z.object({
    language: z.enum(['en','ar']).optional(),
    website: z.string().max(0).optional(),
    items: z
      .array(
        z
          .object({
            id: z.string().max(64),
            quantity: z.number().int().min(1).max(10),
            secondProductId: z.string().max(64).optional(),
            freeProductId: z.string().max(64).optional(),
          })
          .superRefine((item, context) => {
            const product = list.find((candidate) => candidate.id === item.id);
            if (!product) {
              context.addIssue({
                code: 'custom',
                path: ['id'],
                message: 'Choose a valid product.',
              });
              return;
            }
            for (const field of ['secondProductId', 'freeProductId'] as const) {
              if (item[field] === undefined) continue;
              const selected = list.find((candidate) => candidate.id === item[field]);
              if (product.offer !== 'b2g1' || selected?.offer !== 'b2g1')
                context.addIssue({
                  code: 'custom',
                  path: [field],
                  message:
                    field === 'secondProductId'
                      ? 'Choose a valid second paid burner for your offer.'
                      : 'Choose a valid free burner for your offer.',
                });
            }
          }),
      )
      .min(1)
      .max(list.length),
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
export const checkoutSchema = checkoutSchemaFor(products);
export type CheckoutInput = z.infer<typeof checkoutSchema>;

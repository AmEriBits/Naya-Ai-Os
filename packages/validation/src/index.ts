import { z } from "zod";

export const quoteLineSchema = z.object({
  itemName: z.string().trim().min(1).max(160),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

export const quoteTotalSchema = z.object({
  items: z.array(quoteLineSchema).min(1).max(100),
});

export const shoppingRequestSchema = z.object({
  title: z.string().trim().min(1).max(160),
  budgetLimit: z.number().nonnegative().nullable().optional(),
  items: z
    .array(
      z.object({
        itemName: z.string().trim().min(1).max(160),
        quantity: z.number().positive(),
        unit: z.string().trim().min(1).max(32),
      }),
    )
    .min(1)
    .max(100),
});

export const householdSchema = z.object({
  name: z.string().trim().min(1).max(160),
  serviceArea: z.string().trim().min(1).max(160),
});

export const paymentSchema = z.object({
  orderId: z.string().uuid(),
  idempotencyKey: z.string().min(1).max(128),
});

export const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export type QuoteTotalInput = z.infer<typeof quoteTotalSchema>;
export type ShoppingRequestInput = z.infer<typeof shoppingRequestSchema>;
export type HouseholdInput = z.infer<typeof householdSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;

import { z } from 'zod';

export const lowStockAlertsParamsSchema = z.object({
  company_id: z.coerce.number().int().positive({ message: "Invalid company_id. Must be a positive integer." }),
});

export type LowStockAlertsParams = z.infer<typeof lowStockAlertsParamsSchema>;

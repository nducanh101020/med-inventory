import { z } from 'zod';
import { parseIsoOrVnDate } from '../../sheets/vn-parser';
import { refreshQuerySchema } from './refresh-query.schema';

const optionalQueryDateSchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) {
      return undefined;
    }
    const parsed = parseIsoOrVnDate(value);
    if (!parsed) {
      ctx.addIssue({
        code: 'custom',
        message: 'Invalid date format; expected YYYY-MM-DD or DD/MM/YYYY',
      });
      return z.NEVER;
    }
    return parsed.isoDate;
  });

const dateRangeFields = {
  refresh: refreshQuerySchema.shape.refresh,
  from: optionalQueryDateSchema,
  to: optionalQueryDateSchema,
};

function validateDateRangeOrder(
  value: { from?: string; to?: string },
  ctx: z.RefinementCtx,
): void {
  if (value.from && value.to && value.from > value.to) {
    ctx.addIssue({
      code: 'custom',
      path: ['from'],
      message: '"from" date must be on or before "to" date',
    });
  }
}

export const dateRangeRefreshQuerySchema = z
  .object(dateRangeFields)
  .strict()
  .superRefine(validateDateRangeOrder);

export const historyFilterQuerySchema = z
  .object({
    ...dateRangeFields,
    department: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .superRefine(validateDateRangeOrder);

export const retailHistoryQuerySchema = historyFilterQuerySchema;

export type DateRangeRefreshQuery = z.infer<typeof dateRangeRefreshQuerySchema>;
export type HistoryFilterQuery = z.infer<typeof historyFilterQuerySchema>;
export type RetailHistoryQuery = HistoryFilterQuery;

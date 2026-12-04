import { z } from 'zod';
import { parseVnDate } from '../../sheets/vn-parser';
import { refreshQuerySchema } from './refresh-query.schema';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseQueryDate(raw: string): string | null {
  const trimmed = raw.trim();
  const isoMatch = ISO_DATE_PATTERN.exec(trimmed);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    const candidate = new Date(Date.UTC(year, month - 1, day));
    if (
      candidate.getUTCFullYear() !== year ||
      candidate.getUTCMonth() !== month - 1 ||
      candidate.getUTCDate() !== day
    ) {
      return null;
    }
    return trimmed;
  }

  return parseVnDate(trimmed)?.isoDate ?? null;
}

const optionalQueryDateSchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) {
      return undefined;
    }
    const isoDate = parseQueryDate(value);
    if (!isoDate) {
      ctx.addIssue({
        code: 'custom',
        message: 'Invalid date format; expected YYYY-MM-DD or DD/MM/YYYY',
      });
      return z.NEVER;
    }
    return isoDate;
  });

export const dateRangeRefreshQuerySchema = refreshQuerySchema
  .extend({
    from: optionalQueryDateSchema,
    to: optionalQueryDateSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['from'],
        message: '"from" date must be on or before "to" date',
      });
    }
  });

export type DateRangeRefreshQuery = z.infer<typeof dateRangeRefreshQuerySchema>;

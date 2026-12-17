import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

const GOOGLE_SHEETS_URL_PATTERN =
  /^https?:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)(?:[/?#].*)?$/i;
const RAW_SPREADSHEET_ID_PATTERN = /^[a-zA-Z0-9-_]+$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const A1_RANGE_PATTERN =
  /^([^!]+)!(A[1-9]\d*):([A-Z]{1,3}(?:[1-9]\d*)?)$/i;

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Extracts a spreadsheetId from a full Google Sheets URL or validates a raw ID. */
export function parseSpreadsheetInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new BadRequestException('Spreadsheet link or ID must not be empty');
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const matched = GOOGLE_SHEETS_URL_PATTERN.exec(trimmed);
    if (!matched?.[1]) {
      throw new BadRequestException(
        'Invalid Google Sheets URL: expected https://docs.google.com/spreadsheets/d/<ID>',
      );
    }
    return matched[1];
  }

  if (!RAW_SPREADSHEET_ID_PATTERN.test(trimmed)) {
    throw new BadRequestException(
      'Invalid spreadsheet ID: only letters, numbers, "-" and "_" are allowed',
    );
  }
  return trimmed;
}

/** Validates and normalizes `<TabName>!A<row>:<Col>[row]`, enforcing start column A. */
export function normalizeSheetRange(raw: string): string {
  const trimmed = raw.trim();
  const matched = A1_RANGE_PATTERN.exec(trimmed);
  if (!matched) {
    throw new BadRequestException(
      `Invalid A1 range "${raw}": expected <TabName>!A<row>:<Col>[row] starting at column A`,
    );
  }

  const [, rawTab, fromCell, toCell] = matched;
  const tab = rawTab.trim();
  if (!tab) {
    throw new BadRequestException('Sheet tab name must not be empty');
  }

  return `${tab}!${fromCell.toUpperCase()}:${toCell.toUpperCase()}`;
}

export function buildSpreadsheetUrl(spreadsheetId: string): string {
  return spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    : '';
}

const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, {
    message: 'summaryDate must be a valid YYYY-MM-DD date',
  });

const linkOrIdSchema = z
  .string()
  .trim()
  .min(1, 'Spreadsheet link or ID is required')
  .transform((value, ctx) => {
    try {
      return parseSpreadsheetInput(value);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'Invalid spreadsheet link',
      });
      return z.NEVER;
    }
  });

const optionalLinkOrIdSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) {
      return '';
    }
    try {
      return parseSpreadsheetInput(value);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'Invalid spreadsheet link',
      });
      return z.NEVER;
    }
  });

const rangeSchema = z
  .string()
  .trim()
  .min(1, 'Sheet range is required')
  .transform((value, ctx) => {
    try {
      return normalizeSheetRange(value);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'Invalid A1 range',
      });
      return z.NEVER;
    }
  });

export const updateSheetSettingsSchema = z
  .object({
    summaryDate: isoDateSchema,
    sheets: z
      .object({
        retailWarehouse: z
          .object({
            spreadsheetLinkOrId: linkOrIdSchema,
            summaryRange: rangeSchema,
            historyRange: rangeSchema,
            hospitalReportRange: rangeSchema.optional(),
          })
          .strict(),
        mainWarehouse: z
          .object({
            spreadsheetLinkOrId: linkOrIdSchema,
            summaryRange: rangeSchema,
            inboundRange: rangeSchema,
            outboundRange: rangeSchema,
            catalogRange: rangeSchema,
          })
          .strict(),
        tenders: z
          .object({
            spreadsheetLinkOrId: linkOrIdSchema,
            contractsRange: rangeSchema,
            itemsRange: rangeSchema,
          })
          .strict(),
        chemicalTenders: z
          .object({
            spreadsheetLinkOrId: optionalLinkOrIdSchema,
            contractsRange: rangeSchema,
            itemsRange: rangeSchema,
          })
          .strict()
          .optional(),
      })
      .strict(),
  })
  .strict();

export type ValidatedUpdateSheetSettings = z.infer<
  typeof updateSheetSettingsSchema
>;

export const storedSheetConfigSchema = z.object({
  summaryDate: isoDateSchema,
  updatedAt: z.string().min(1),
  sheets: z.object({
    retailWarehouse: z.object({
      spreadsheetId: z.string().min(1),
      summaryRange: z.string().min(1),
      historyRange: z.string().min(1),
      hospitalReportRange: z.string().min(1).optional(),
    }),
    mainWarehouse: z.object({
      spreadsheetId: z.string().min(1),
      summaryRange: z.string().min(1),
      inboundRange: z.string().min(1),
      outboundRange: z.string().min(1),
      // Optional on purpose: configs saved before the DM_VatTu slot existed
      // must still validate, otherwise the KV adapter drops the whole hospital
      // sheet config and the app falls back to empty env defaults.
      catalogRange: z.string().min(1).optional(),
    }),
    tenders: z.object({
      spreadsheetId: z.string().min(1),
      contractsRange: z.string().min(1),
      itemsRange: z.string().min(1),
    }),
    chemicalTenders: z
      .object({
        spreadsheetId: z.string(),
        contractsRange: z.string().min(1),
        itemsRange: z.string().min(1),
      })
      .optional(),
  }),
});

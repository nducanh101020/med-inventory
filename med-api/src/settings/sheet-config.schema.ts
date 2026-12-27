import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import {
  CHEMICAL_TENDERS_CONTRACTS_RANGE,
  CHEMICAL_TENDERS_INVOICE_RANGE,
  CHEMICAL_TENDERS_ITEMS_RANGE,
  CUSTOM_VTTH_ITEMS_RANGE,
  MAIN_CATALOG_RANGE,
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
  ORDER_CONFIRMATION_RANGE,
  RETAIL_HISTORY_RANGE,
  RETAIL_HOSPITAL_REPORT_RANGE,
  RETAIL_SUMMARY_RANGE,
  TENDERS_CONTRACTS_RANGE,
  TENDERS_INVOICE_RANGE,
  TENDERS_ITEMS_RANGE,
} from './sheet-config.constants';

const GOOGLE_SHEETS_URL_PATTERN =
  /^https?:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)(?:[/?#].*)?$/i;
const RAW_SPREADSHEET_ID_PATTERN = /^[a-zA-Z0-9-_]+$/;
export const TENDER_SOURCE_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const A1_RANGE_PATTERN =
  /^([^!]+)!(A[1-9]\d*):([A-Z]{1,3}(?:[1-9]\d*)?)$/i;
const ANY_COLUMN_RANGE_PATTERN =
  /^([^!]+)!([A-Z]{1,3}[1-9]\d*):([A-Z]{1,3}(?:[1-9]\d*)?)$/i;

export const tenderSourceIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(
    TENDER_SOURCE_ID_PATTERN,
    'Tender source id must be a lowercase slug containing only a-z, 0-9, and "-"',
  );

export function getTenderSourceDefaultRanges(
  formatPreset: 'vtth' | 'hcxn',
): { contractsRange: string; itemsRange: string } {
  return formatPreset === 'hcxn'
    ? {
        contractsRange: CHEMICAL_TENDERS_CONTRACTS_RANGE,
        itemsRange: CHEMICAL_TENDERS_ITEMS_RANGE,
      }
    : {
        contractsRange: TENDERS_CONTRACTS_RANGE,
        itemsRange: CUSTOM_VTTH_ITEMS_RANGE,
      };
}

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

/** Validates and normalizes `<TabName>!<Col><row>:<Col>[row]`, allowing any start column (e.g. `AA1:AF`). */
export function normalizeAnyStartColumnSheetRange(raw: string): string {
  const trimmed = raw.trim();
  const matched = ANY_COLUMN_RANGE_PATTERN.exec(trimmed);
  if (!matched) {
    throw new BadRequestException(
      `Invalid range "${raw}": expected <TabName>!<Col><row>:<Col>[row]`,
    );
  }

  const [, rawTab, fromCell, toCell] = matched;
  const tab = rawTab.trim();
  if (!tab) {
    throw new BadRequestException('Sheet tab name must not be empty');
  }

  return `${tab}!${fromCell.toUpperCase()}:${toCell.toUpperCase()}`;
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

const optionalRangeSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) {
      return '';
    }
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

const optionalAnyColumnRangeSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) {
      return '';
    }
    try {
      return normalizeAnyStartColumnSheetRange(value);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'Invalid range',
      });
      return z.NEVER;
    }
  });

const requiredLinkOrIdSchema = z
  .string()
  .trim()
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

const tenderSourceUpdateSchema = z
  .object({
    id: z
      .string()
      .trim()
      .toLowerCase()
      .refine((value) => TENDER_SOURCE_ID_PATTERN.test(value), {
        message:
          'Tender source id must be a lowercase slug containing only a-z, 0-9, and "-"',
      }),
    name: z.string().trim().min(1, 'Tender source name must not be empty'),
    formatPreset: z.enum(['vtth', 'hcxn']),
    spreadsheetLinkOrId: requiredLinkOrIdSchema,
    contractsRange: optionalRangeSchema.optional().default(''),
    itemsRange: optionalRangeSchema.optional().default(''),
    pinnedToSidebar: z.boolean().optional().default(false),
  })
  .strict()
  .transform((val) => {
    const defaults = getTenderSourceDefaultRanges(val.formatPreset);
    return {
      id: val.id,
      name: val.name,
      formatPreset: val.formatPreset,
      spreadsheetLinkOrId: val.spreadsheetLinkOrId,
      contractsRange: val.contractsRange || defaults.contractsRange,
      itemsRange: val.itemsRange || defaults.itemsRange,
      pinnedToSidebar: Boolean(val.pinnedToSidebar),
    };
  });

const tenderSourcesUpdateArraySchema = z
  .array(tenderSourceUpdateSchema)
  .optional()
  .default([])
  .superRefine((sources, ctx) => {
    const seen = new Set<string>();
    sources.forEach((source, index) => {
      if (seen.has(source.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'id'],
          message: `Duplicate tender source id "${source.id}"`,
        });
      }
      seen.add(source.id);
    });
  });

/**
 * Resolves a range field: falls back to `defaultRange` when the module has no
 * configured spreadsheetId and the range is blank; requires a non-empty range
 * when a spreadsheetId is provided.
 */
function resolveModuleRange(
  value: string,
  defaultRange: string,
  hasSpreadsheet: boolean,
  fieldName: string,
  ctx: z.RefinementCtx,
): string {
  if (value) {
    return value;
  }
  if (!hasSpreadsheet) {
    return defaultRange;
  }
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: [fieldName],
    message: 'Sheet range is required',
  });
  return z.NEVER;
}

function createModuleSheetUpdateSchema<
  TRequired extends Record<string, string>,
  TOptional extends Record<string, string> = Record<never, string>,
>(requiredDefaults: TRequired, optionalDefaults?: TOptional) {
  const shape = {
    spreadsheetLinkOrId: optionalLinkOrIdSchema,
    ...Object.fromEntries(
      Object.keys(requiredDefaults).map((key) => [key, optionalRangeSchema]),
    ),
    ...Object.fromEntries(
      Object.keys(optionalDefaults ?? {}).map((key) => [
        key,
        optionalRangeSchema.optional(),
      ]),
    ),
  } as {
    spreadsheetLinkOrId: typeof optionalLinkOrIdSchema;
  } & {
    [K in keyof TRequired]: typeof optionalRangeSchema;
  } & {
    [K in keyof TOptional]: z.ZodOptional<typeof optionalRangeSchema>;
  };

  return z
    .object(shape)
    .strict()
    .transform((val, ctx) => {
      const record = val as Record<string, string | undefined>;
      const spreadsheetLinkOrId = record.spreadsheetLinkOrId ?? '';
      const hasSpreadsheet = Boolean(spreadsheetLinkOrId);
      const resolved: Record<string, string> = {
        spreadsheetLinkOrId,
      };

      for (const [key, defaultRange] of Object.entries(requiredDefaults)) {
        resolved[key] = resolveModuleRange(
          record[key] ?? '',
          defaultRange,
          hasSpreadsheet,
          key,
          ctx,
        );
      }

      for (const [key, defaultRange] of Object.entries(
        optionalDefaults ?? {},
      )) {
        const value = record[key];
        if (value !== undefined) {
          resolved[key] = resolveModuleRange(
            value,
            defaultRange,
            hasSpreadsheet,
            key,
            ctx,
          );
        }
      }

      return resolved as {
        spreadsheetLinkOrId: string;
      } & {
        [K in keyof TRequired]: string;
      } & {
        [K in keyof TOptional]?: string;
      };
    });
}

export const updateSheetSettingsSchema = z
  .object({
    summaryDate: isoDateSchema,
    sheets: z
      .object({
        retailWarehouse: createModuleSheetUpdateSchema(
          {
            summaryRange: RETAIL_SUMMARY_RANGE,
            historyRange: RETAIL_HISTORY_RANGE,
          },
          {
            hospitalReportRange: RETAIL_HOSPITAL_REPORT_RANGE,
          },
        ),
        mainWarehouse: z
          .object({
            spreadsheetLinkOrId: optionalLinkOrIdSchema,
            summaryRange: optionalRangeSchema,
            inboundRange: optionalRangeSchema,
            outboundRange: optionalRangeSchema,
            catalogRange: optionalRangeSchema,
            departmentUsageSpreadsheetLinkOrId: optionalLinkOrIdSchema.optional(),
            departmentUsageRange: optionalAnyColumnRangeSchema.optional(),
          })
          .strict()
          .transform((val, ctx) => {
            const hasSpreadsheet = Boolean(val.spreadsheetLinkOrId);
            return {
              spreadsheetLinkOrId: val.spreadsheetLinkOrId,
              summaryRange: resolveModuleRange(
                val.summaryRange,
                MAIN_SUMMARY_RANGE,
                hasSpreadsheet,
                'summaryRange',
                ctx,
              ),
              inboundRange: resolveModuleRange(
                val.inboundRange,
                MAIN_INBOUND_RANGE,
                hasSpreadsheet,
                'inboundRange',
                ctx,
              ),
              outboundRange: resolveModuleRange(
                val.outboundRange,
                MAIN_OUTBOUND_RANGE,
                hasSpreadsheet,
                'outboundRange',
                ctx,
              ),
              catalogRange: resolveModuleRange(
                val.catalogRange,
                MAIN_CATALOG_RANGE,
                hasSpreadsheet,
                'catalogRange',
                ctx,
              ),
              ...(val.departmentUsageSpreadsheetLinkOrId !== undefined
                ? {
                    departmentUsageSpreadsheetLinkOrId:
                      val.departmentUsageSpreadsheetLinkOrId,
                  }
                : {}),
              ...(val.departmentUsageRange !== undefined
                ? { departmentUsageRange: val.departmentUsageRange }
                : {}),
            };
          }),
        tenders: createModuleSheetUpdateSchema(
          {
            contractsRange: TENDERS_CONTRACTS_RANGE,
            itemsRange: TENDERS_ITEMS_RANGE,
          },
          {
            invoiceRange: TENDERS_INVOICE_RANGE,
          },
        ),
        chemicalTenders: createModuleSheetUpdateSchema(
          {
            contractsRange: CHEMICAL_TENDERS_CONTRACTS_RANGE,
            itemsRange: CHEMICAL_TENDERS_ITEMS_RANGE,
          },
          {
            invoiceRange: CHEMICAL_TENDERS_INVOICE_RANGE,
          },
        ).optional(),
        orderConfirmation: createModuleSheetUpdateSchema({
          range: ORDER_CONFIRMATION_RANGE,
        }).optional(),
        tenderSources: tenderSourcesUpdateArraySchema,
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
      spreadsheetId: z.string(),
      summaryRange: z.string(),
      historyRange: z.string(),
      hospitalReportRange: z.string().optional(),
    }),
    mainWarehouse: z.object({
      spreadsheetId: z.string(),
      summaryRange: z.string(),
      inboundRange: z.string(),
      outboundRange: z.string(),
      // Optional on purpose: configs saved before the DM_VatTu slot existed
      // must still validate, otherwise the KV adapter drops the whole hospital
      // sheet config and the app falls back to empty env defaults.
      catalogRange: z.string().optional(),
      departmentUsageSpreadsheetId: z.string().optional(),
      departmentUsageRange: z.string().optional(),
    }),
    tenders: z.object({
      spreadsheetId: z.string(),
      contractsRange: z.string(),
      itemsRange: z.string(),
      invoiceRange: z.string().optional(),
    }),
    chemicalTenders: z
      .object({
        spreadsheetId: z.string(),
        contractsRange: z.string(),
        itemsRange: z.string(),
        invoiceRange: z.string().optional(),
      })
      .optional(),
    orderConfirmation: z
      .object({
        spreadsheetId: z.string(),
        range: z.string(),
      })
      .optional(),
    tenderSources: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1),
          formatPreset: z.enum(['vtth', 'hcxn']),
          spreadsheetId: z.string().min(1),
          contractsRange: z.string(),
          itemsRange: z.string(),
          pinnedToSidebar: z.boolean().optional(),
        }),
      )
      .optional(),
  }),
});

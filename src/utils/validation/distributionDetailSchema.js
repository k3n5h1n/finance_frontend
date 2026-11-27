import { z } from "zod";

export const DISTRIBUTION_DETAIL_TYPES = [
  "CAPITAL_GAIN",
  "CAPITAL_GAIN_DEDUCTIBLE",
  "DIVIDENDS_ELIGIBLE",
  "DIVIDENDS_NON_ELIGIBLE",
  "FOREIGN_INCOME_BUSINESS",
  "FOREIGN_INCOME_NON_BUSINESS",
  "FOREIGN_INCOME_TAX_PAID_BUSINESS",
  "FOREIGN_INCOME_TAX_PAID_NON_BUSINESS",
  "INTEREST",
  "NON_REPORTABLE",
  "RETURN_OF_CAPITAL",
  "UNCATEGORIZED",
];

export function formatDistributionDetailType(type) {
  if (!type) return "—";
  return String(type)
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatDistributionAmount(amount) {
  if (amount == null || amount === "") return "—";
  return new Intl.NumberFormat("en-CA", {
    minimumFractionDigits: 5,
    maximumFractionDigits: 5,
  }).format(Number(amount));
}

export const distributionDetailSchema = z.object({
  type: z.enum(DISTRIBUTION_DETAIL_TYPES, { message: "Type is required" }),
  amount: z.coerce
    .number({ invalid_type_error: "Amount is required" })
    .finite("Enter a valid amount"),
});

export function distributionDetailToFormValues(detail) {
  return {
    type: detail?.type ?? "DIVIDENDS_ELIGIBLE",
    amount: detail?.amount ?? "",
  };
}

export function formValuesToDistributionDetailPayload(data, distributionId) {
  return {
    // Required by API today; prefer path id only once schema drops this field.
    distribution_id: distributionId,
    type: data.type,
    amount: data.amount,
  };
}

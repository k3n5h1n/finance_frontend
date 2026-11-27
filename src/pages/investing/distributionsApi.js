import { DISTRIBUTIONS_API } from "./apiConfig";
import { orgFetch } from "../../utils/orgRequest";

async function parseResponseBody(res) {
  const text = await res.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function formatApiError(data) {
  if (data == null) return null;
  if (typeof data === "string") {
    if (data.includes("<html") || data.includes("<!doctype")) {
      const titleMatch = data.match(/<title>([^<]*)<\/title>/i);
      if (titleMatch?.[1]) return titleMatch[1];
      return "Request failed";
    }
    return data;
  }
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail
      .map((item) => item?.msg ?? item?.message ?? JSON.stringify(item))
      .join("; ");
  }
  if (data.messages?.json) {
    return Object.entries(data.messages.json)
      .map(([field, msgs]) =>
        `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`
      )
      .join("; ");
  }
  if (data.messages?.headers) {
    return Object.entries(data.messages.headers)
      .map(([field, msgs]) =>
        `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`
      )
      .join("; ");
  }
  if (data.message) return data.message;
  if (data.error) return data.error;
  return null;
}

function normalizeListResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.distributions)) return data.distributions;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function listDistributions(organizationId) {
  const res = await orgFetch(DISTRIBUTIONS_API.LIST, {}, organizationId);
  const data = await parseResponseBody(res);

  if (!res.ok) {
    const detail = formatApiError(data);
    throw new Error(
      `Failed to load distributions (${res.status})${detail ? `: ${detail}` : ""}`
    );
  }

  return normalizeListResponse(data);
}

/**
 * Create a distribution detail under POST /distribution/{id}/detail.
 * Body still requires distribution_id (same as path) until the API drops it.
 */
export async function createDistributionDetail(
  organizationId,
  distributionId,
  payload
) {
  const res = await orgFetch(
    DISTRIBUTIONS_API.CREATE_DETAIL(distributionId),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    organizationId
  );
  const data = await parseResponseBody(res);

  if (!res.ok) {
    const detail = formatApiError(data);
    throw new Error(
      `Failed to create distribution detail (${res.status})${detail ? `: ${detail}` : ""}`
    );
  }

  return data;
}

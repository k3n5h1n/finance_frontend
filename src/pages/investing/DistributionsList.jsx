import { useState, useEffect, useMemo, useCallback, Fragment } from "react";
import { listDistributions } from "./distributionsApi";
import { formatInvestmentDate } from "./investmentUtils";
import {
  formatDistributionDetailType,
  formatDistributionAmount,
} from "../../utils/validation/distributionDetailSchema";
import DistributionDetailModal from "./DistributionDetailModal";
import { useOrganization } from "../../context/OrganizationContext";
import "./investing.css";

function sortDistributionsDefault(distributions) {
  return [...distributions].sort((a, b) => {
    const payA = a.date_payment ?? a.date_ex ?? "";
    const payB = b.date_payment ?? b.date_ex ?? "";
    if (payA !== payB) return payB.localeCompare(payA);
    const symbolA = a.resource?.instrument?.symbol ?? "";
    const symbolB = b.resource?.instrument?.symbol ?? "";
    return symbolA.localeCompare(symbolB);
  });
}

function sortDetails(details) {
  return [...(details ?? [])].sort((a, b) =>
    formatDistributionDetailType(a.type).localeCompare(
      formatDistributionDetailType(b.type)
    )
  );
}

export default function DistributionsList() {
  const { selectedOrganizationId } = useOrganization();
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [detailModal, setDetailModal] = useState({
    open: false,
    distribution: null,
  });

  const sortedDistributions = useMemo(
    () => sortDistributionsDefault(distributions),
    [distributions]
  );

  const fetchDistributions = useCallback(async () => {
    if (selectedOrganizationId == null) return;

    setLoading(true);
    setError(null);

    try {
      const data = await listDistributions(selectedOrganizationId);
      setDistributions(data);
    } catch (err) {
      console.error("Failed to fetch distributions:", err);
      setDistributions([]);
      setError(err.message ?? "Failed to load distributions.");
    } finally {
      setLoading(false);
    }
  }, [selectedOrganizationId]);

  useEffect(() => {
    fetchDistributions();
  }, [fetchDistributions]);

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddDetail = (distribution) => {
    setExpandedIds((prev) => new Set(prev).add(distribution.id));
    setDetailModal({ open: true, distribution });
  };

  const closeDetailModal = (refresh) => {
    setDetailModal({ open: false, distribution: null });
    if (refresh) fetchDistributions();
  };

  if (loading) return <p className="p-4">Loading...</p>;

  if (error) {
    return (
      <>
        <div className="d-flex justify-content-between mb-3">
          <h3>Distributions</h3>
        </div>
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </>
    );
  }

  const colSpan = 8;

  return (
    <>
      <div className="d-flex justify-content-between mb-3">
        <h3>Distributions</h3>
      </div>

      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th style={{ width: "1%" }}></th>
              <th>Symbol</th>
              <th>Instrument</th>
              <th>Ex date</th>
              <th>Record date</th>
              <th>Payment date</th>
              <th className="text-end">Total</th>
              <th className="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedDistributions.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="text-center text-muted py-4">
                  No distributions found
                </td>
              </tr>
            ) : (
              sortedDistributions.map((distribution) => {
                const instrument = distribution.resource?.instrument;
                const details = sortDetails(distribution.details);
                const isExpanded = expandedIds.has(distribution.id);
                const isPosted = Boolean(distribution.is_posted);

                return (
                  <Fragment key={distribution.id}>
                    <tr>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 distribution-toggle"
                          aria-expanded={isExpanded}
                          title={
                            isExpanded
                              ? "Hide distribution details"
                              : "Show distribution details"
                          }
                          onClick={() => toggleExpanded(distribution.id)}
                        >
                          <i
                            className={`bi ${isExpanded ? "bi-chevron-down" : "bi-chevron-right"}`}
                          ></i>
                        </button>
                      </td>
                      <td>
                        <span className="me-1">
                          {instrument?.symbol || "—"}
                        </span>
                        {details.length > 0 && (
                          <span className="badge text-bg-secondary">
                            {details.length}
                          </span>
                        )}
                      </td>
                      <td>{distribution.resource?.name ?? "—"}</td>
                      <td>{formatInvestmentDate(distribution.date_ex)}</td>
                      <td>{formatInvestmentDate(distribution.date_record)}</td>
                      <td>{formatInvestmentDate(distribution.date_payment)}</td>
                      <td className="text-end font-monospace">
                        {formatDistributionAmount(distribution.total_amount)}
                      </td>
                      <td className="text-center">
                        {isPosted ? (
                          <span className="badge text-bg-success">Posted</span>
                        ) : (
                          <span className="badge text-bg-secondary">Draft</span>
                        )}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="distribution-details-row">
                        <td colSpan={colSpan} className="p-0">
                          <div className="distribution-details-panel">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <span className="fw-semibold">Details</span>
                              {!isPosted && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => openAddDetail(distribution)}
                                >
                                  Add detail
                                </button>
                              )}
                            </div>

                            <div className="table-responsive">
                              <table className="table table-sm mb-0 distribution-details-table">
                                <thead>
                                  <tr>
                                    <th>Type</th>
                                    <th className="text-end">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {details.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={2}
                                        className="text-center text-muted py-3"
                                      >
                                        No details yet
                                      </td>
                                    </tr>
                                  ) : (
                                    details.map((detail) => (
                                      <tr key={detail.id}>
                                        <td>
                                          {formatDistributionDetailType(
                                            detail.type
                                          )}
                                        </td>
                                        <td className="text-end font-monospace">
                                          {formatDistributionAmount(
                                            detail.amount
                                          )}
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <DistributionDetailModal
        isOpen={detailModal.open}
        onClose={closeDetailModal}
        distribution={detailModal.distribution}
      />
    </>
  );
}

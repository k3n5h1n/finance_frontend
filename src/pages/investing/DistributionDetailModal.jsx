import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DISTRIBUTION_DETAIL_TYPES,
  distributionDetailSchema,
  distributionDetailToFormValues,
  formValuesToDistributionDetailPayload,
  formatDistributionDetailType,
} from "../../utils/validation/distributionDetailSchema";
import { createDistributionDetail } from "./distributionsApi";
import { useOrganization } from "../../context/OrganizationContext";
import { useAppDialog } from "../../hooks/useAppDialog";
import { useEscapeToClose } from "../../hooks/useEscapeToClose";

export default function DistributionDetailModal({
  isOpen,
  onClose,
  distribution,
}) {
  const { selectedOrganizationId } = useOrganization();
  const { alert, dialogProps, Dialog } = useAppDialog();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isValid, isDirty },
  } = useForm({
    resolver: zodResolver(distributionDetailSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: distributionDetailToFormValues(null),
  });

  useEscapeToClose(isOpen, () => onClose(false));

  useEffect(() => {
    if (isOpen) {
      reset(distributionDetailToFormValues(null));
    }
  }, [isOpen, reset]);

  if (!isOpen || distribution == null) return null;

  const symbol =
    distribution.resource?.instrument?.symbol ||
    distribution.resource?.name ||
    `Distribution #${distribution.id}`;

  const onSubmit = async (data) => {
    try {
      const payload = formValuesToDistributionDetailPayload(
        data,
        distribution.id
      );
      await createDistributionDetail(
        selectedOrganizationId,
        distribution.id,
        payload
      );
      onClose(true);
    } catch (err) {
      console.error("Save failed", err);
      await alert({
        title: "Save failed",
        message: err.message ?? "Error saving distribution detail.",
        confirmVariant: "danger",
      });
    }
  };

  return (
    <>
      <div
        className="modal show d-block"
        tabIndex="-1"
        aria-modal="true"
        role="dialog"
      >
        <div className="modal-dialog">
          <div className="modal-content">
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-header">
                <h5 className="modal-title">Add distribution detail</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => onClose(false)}
                />
              </div>

              <div className="modal-body">
                <p className="text-muted small mb-3">{symbol}</p>

                <div className="mb-3">
                  <label className="form-label">Type</label>
                  <select
                    className={`form-select ${errors.type ? "is-invalid" : ""}`}
                    {...register("type")}
                  >
                    {DISTRIBUTION_DETAIL_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {formatDistributionDetailType(type)}
                      </option>
                    ))}
                  </select>
                  {errors.type && (
                    <div className="invalid-feedback">{errors.type.message}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="any"
                    className={`form-control ${errors.amount ? "is-invalid" : ""}`}
                    {...register("amount")}
                  />
                  {errors.amount && (
                    <div className="invalid-feedback">
                      {errors.amount.message}
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary bi-x-circle"
                  title="Cancel"
                  onClick={() => onClose(false)}
                ></button>
                <button
                  type="submit"
                  className="btn btn-primary bi-save"
                  title="Create detail"
                  disabled={!isDirty || !isValid || isSubmitting}
                ></button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <Dialog {...dialogProps} />
    </>
  );
}

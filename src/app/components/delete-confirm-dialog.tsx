"use client";

import { useEffect } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";

type DeleteConfirmDialogProps = {
  isOpen: boolean;
  destination: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteConfirmDialog({
  isOpen,
  destination,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isDeleting) {
        onCancel();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="confirm-dialog-backdrop"
      role="presentation"
      onClick={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-trip-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="confirm-dialog-icon" aria-hidden="true">
          <Trash2 size={20} />
        </div>
        <h2 id="delete-trip-dialog-title">Delete saved trip?</h2>
        <p>
          Are you sure you want to delete your{" "}
          <strong>{destination}</strong> itinerary? This action cannot be
          undone.
        </p>
        <div className="confirm-dialog-actions">
          <button
            type="button"
            className="confirm-dialog-cancel"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="confirm-dialog-confirm"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <LoaderCircle
                  size={15}
                  className="trip-spinner"
                  aria-hidden="true"
                />
                Deleting...
              </>
            ) : (
              "Delete trip"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

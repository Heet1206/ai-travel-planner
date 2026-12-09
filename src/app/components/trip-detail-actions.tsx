"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import DeleteConfirmDialog from "./delete-confirm-dialog";

export default function TripDetailActions({
  tripId,
  destination,
}: {
  tripId: string;
  destination: string;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleDelete() {
    if (isDeleting) return;
    setIsDeleting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/trips/${tripId}`, {
        method: "DELETE",
      });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "object" &&
          data.error !== null &&
          "message" in data.error &&
          typeof data.error.message === "string"
            ? data.error.message
            : "Could not delete this trip. Please try again.";
        setErrorMessage(message);
        setConfirmOpen(false);
        return;
      }

      router.push("/my-trips");
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the server to delete this trip.");
      setConfirmOpen(false);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="trip-detail-actions">
      <button
        type="button"
        className="saved-trip-delete-btn"
        onClick={() => setConfirmOpen(true)}
        disabled={isDeleting}
      >
        <Trash2 size={15} aria-hidden="true" />
        Delete trip
      </button>

      {errorMessage && (
        <p className="trip-detail-delete-error" role="alert">
          {errorMessage}
        </p>
      )}

      <DeleteConfirmDialog
        isOpen={confirmOpen}
        destination={destination}
        isDeleting={isDeleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

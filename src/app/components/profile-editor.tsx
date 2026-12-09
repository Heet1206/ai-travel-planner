"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Check, LoaderCircle, LogOut, Pencil, X } from "lucide-react";

export default function ProfileEditor({
  initialName,
}: {
  initialName: string;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const [displayName, setDisplayName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setFeedback({
        type: "error",
        message: "Name must be between 2 and 60 characters.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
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
            : "Failed to update profile. Please try again.";
        setFeedback({ type: "error", message });
        return;
      }

      setDisplayName(trimmed);
      setIsEditing(false);
      await update({ name: trimmed });
      router.refresh();
      setFeedback({
        type: "success",
        message: "Profile updated successfully.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to reach the server. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="profile-editor-wrap">
      <div className="profile-editor-actions">
        {!isEditing && (
          <button
            type="button"
            className="profile-edit-btn"
            onClick={() => {
              setName(displayName);
              setFeedback(null);
              setIsEditing(true);
            }}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit profile
          </button>
        )}

        <button
          type="button"
          className="profile-logout-btn"
          onClick={() => void signOut({ redirectTo: "/" })}
        >
          <LogOut size={14} aria-hidden="true" />
          Logout
        </button>
      </div>

      {isEditing && (
        <form onSubmit={handleSave} className="profile-edit-form">
          <label htmlFor="profile-name-input" className="profile-edit-label">
            Display name
          </label>
          <div className="profile-edit-row">
            <input
              id="profile-name-input"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={60}
              required
              disabled={isSaving}
            />
            <button
              type="submit"
              className="profile-edit-save"
              disabled={isSaving}
            >
              {isSaving ? (
                <LoaderCircle
                  size={14}
                  className="trip-spinner"
                  aria-hidden="true"
                />
              ) : (
                <Check size={14} aria-hidden="true" />
              )}
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className="profile-edit-cancel"
              onClick={() => setIsEditing(false)}
              disabled={isSaving}
            >
              <X size={14} aria-hidden="true" />
              Cancel
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <p
          className={`profile-edit-feedback ${
            feedback.type === "success" ? "is-success" : "is-error"
          }`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}

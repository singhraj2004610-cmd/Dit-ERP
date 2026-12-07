
import { useState } from "react";

const API = "http://localhost:5122/api/Notices";

function AdminNotices({
  notices = [],
  setNotices,
  user,
  loading = false,
  error = "",
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("All");
  const [status, setStatus] = useState("Published");
  const [scheduledAt, setScheduledAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const [editingNotice, setEditingNotice] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // Convert frontend audience to backend audience.
  const getTargetAudience = (selectedAudience) => {
    switch (selectedAudience) {
      case "Faculty":
        return "Teachers";

      case "Students":
        return "Students";

      default:
        return "Both";
    }
  };

  // Create global recipient targets.
  const getRecipients = (targetAudience) => {
    if (targetAudience === "Both") {
      return [
        { recipientType: "Teachers", recipientReferenceId: null },
        { recipientType: "Students", recipientReferenceId: null },
      ];
    }

    return [
      {
        recipientType: targetAudience,
        recipientReferenceId: null,
      },
    ];
  };

  const getAudienceLabel = (targetAudience) => {
    switch (targetAudience) {
      case "Teachers":
        return "Faculty";

      case "Students":
        return "Students";

      default:
        return "All";
    }
  };

  const normalizeDateForInput = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60000);

    return localDate.toISOString().slice(0, 16);
  };

  const toUtcDate = (dateValue) => {
    if (!dateValue) return "";

    return new Date(dateValue).toISOString();
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "Not set";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Not set";

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const normalizeNotice = (notice) => ({
    ...notice,
    audience: getAudienceLabel(notice.targetAudience),
    date: formatDate(notice.createdAt),
  });

  const getErrorMessage = async (response) => {
    const data = await response.json().catch(() => null);

    if (data?.message) return data.message;
    if (data?.title) return data.title;

    return `Request failed (${response.status}).`;
  };

  // Add recipient targets to FormData.
  const appendRecipients = (formData, recipients) => {
    recipients.forEach((recipient, index) => {
      formData.append(
        `Recipients[${index}].RecipientType`,
        recipient.recipientType ?? recipient.RecipientType,
      );

      const referenceId =
        recipient.recipientReferenceId ??
        recipient.RecipientReferenceId;

      if (referenceId != null) {
        formData.append(
          `Recipients[${index}].RecipientReferenceId`,
          referenceId,
        );
      }
    });
  };

  // Preserve existing recipient targets when the audience is unchanged.
  const getRecipientsForSave = (targetAudience) => {
    if (
      editingNotice &&
      editingNotice.targetAudience === targetAudience &&
      editingNotice.recipients?.length > 0
    ) {
      return editingNotice.recipients;
    }

    return getRecipients(targetAudience);
  };

  const resetForm = () => {
    setTitle("");
    setMessage("");
    setAudience("All");
    setStatus("Published");
    setScheduledAt("");
    setExpiresAt("");

    setEditingNotice(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    resetForm();
    setActionMessage("");
    setShowForm(true);
  };

  // Open an existing notice for editing.
  const handleEdit = (notice) => {
    setEditingNotice(notice);

    setTitle(notice.title || "");
    setMessage(notice.message || "");
    setAudience(getAudienceLabel(notice.targetAudience));

    setStatus(notice.status || "Draft");

    setScheduledAt(
      normalizeDateForInput(notice.scheduledAt),
    );

    setExpiresAt(
      normalizeDateForInput(notice.expiresAt),
    );

    setActionError("");
    setActionMessage("");
    setShowForm(true);
  };

  // Create or update notice.
  const handleSave = async (e) => {
    e.preventDefault();

    setActionError("");
    setActionMessage("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    if (!title.trim() || !message.trim()) {
      setActionError("Title and message are required.");
      return;
    }

    const targetAudience = getTargetAudience(audience);

    // A scheduled notice must remain a Draft.
    const finalStatus = scheduledAt ? "Draft" : status;

    if (
      scheduledAt &&
      new Date(scheduledAt).getTime() <= Date.now()
    ) {
      setActionError("Scheduled date must be in the future.");
      return;
    }

    if (
      expiresAt &&
      new Date(expiresAt).getTime() <= Date.now()
    ) {
      setActionError("Expiry date must be in the future.");
      return;
    }

    if (
      scheduledAt &&
      expiresAt &&
      new Date(expiresAt) <= new Date(scheduledAt)
    ) {
      setActionError(
        "Expiry date must be later than the scheduled date.",
      );
      return;
    }

    if (
      editingNotice?.status === "Published" &&
      finalStatus === "Draft"
    ) {
      setActionError(
        "Published notices cannot be changed back to Draft.",
      );
      return;
    }

    const recipients = getRecipientsForSave(targetAudience);

    if (!recipients.length) {
      setActionError("At least one recipient is required.");
      return;
    }

    const formData = new FormData();

    formData.append("Title", title.trim());
    formData.append("Message", message.trim());
    formData.append("TargetAudience", targetAudience);
    formData.append("Status", finalStatus);

    formData.append(
      "ScheduledAt",
      scheduledAt ? toUtcDate(scheduledAt) : "",
    );

    formData.append(
      "ExpiresAt",
      expiresAt ? toUtcDate(expiresAt) : "",
    );

    appendRecipients(formData, recipients);

    setSubmitting(true);

    try {
      const isEditing = Boolean(editingNotice);

      const response = await fetch(
        isEditing
          ? `${API}/${editingNotice.id}`
          : API,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();
      const normalized = normalizeNotice(data);

      if (isEditing) {
        setNotices((prev) =>
          prev.map((notice) =>
            notice.id === data.id ? normalized : notice,
          ),
        );

        setActionMessage("Notice updated successfully.");
      } else {
        setNotices((prev) => [normalized, ...prev]);

        setActionMessage(
          finalStatus === "Draft"
            ? "Notice saved as draft successfully."
            : "Notice published successfully.",
        );
      }

      resetForm();
    } catch (err) {
      console.error("Notice save error:", err);

      setActionError(
        err.message || "Unable to save notice.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Publish a saved draft.
  const handlePublishDraft = async (notice) => {
    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    if (notice.scheduledAt) {
      setActionError(
        "This notice has a scheduled date. Remove the scheduled date before publishing it manually.",
      );
      return;
    }

    if (
      notice.expiresAt &&
      new Date(notice.expiresAt).getTime() <= Date.now()
    ) {
      setActionError(
        "This notice has already expired. Edit its expiry date before publishing.",
      );
      return;
    }

    setActionError("");
    setActionMessage("");

    try {
      const formData = new FormData();

      formData.append("Title", notice.title);
      formData.append("Message", notice.message || "");
      formData.append("TargetAudience", notice.targetAudience);
      formData.append("Status", "Published");

      formData.append("ScheduledAt", "");
      formData.append(
        "ExpiresAt",
        notice.expiresAt || "",
      );

      appendRecipients(
        formData,
        notice.recipients || [],
      );

      const response = await fetch(
        `${API}/${notice.id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();
      const normalized = normalizeNotice(data);

      setNotices((prev) =>
        prev.map((item) =>
          item.id === notice.id ? normalized : item,
        ),
      );

      setActionMessage("Notice published successfully.");
    } catch (err) {
      console.error("Notice publishing error:", err);

      setActionError(
        err.message || "Unable to publish notice.",
      );
    }
  };

  // Cancel a published notice.
  const handleCancelNotice = async (notice) => {
    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Cancel notice "${notice.title}"?`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const formData = new FormData();

      formData.append("Title", notice.title);
      formData.append("Message", notice.message || "");
      formData.append("TargetAudience", notice.targetAudience);
      formData.append("Status", "Cancelled");

      formData.append(
        "ScheduledAt",
        notice.scheduledAt || "",
      );

      formData.append(
        "ExpiresAt",
        notice.expiresAt || "",
      );

      appendRecipients(
        formData,
        notice.recipients || [],
      );

      const response = await fetch(
        `${API}/${notice.id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();
      const normalized = normalizeNotice(data);

      setNotices((prev) =>
        prev.map((item) =>
          item.id === notice.id ? normalized : item,
        ),
      );

      setActionMessage("Notice cancelled successfully.");
    } catch (err) {
      console.error("Notice cancellation error:", err);

      setActionError(
        err.message || "Unable to cancel notice.",
      );
    }
  };

  // Permanently delete a draft.
  const handleDeleteDraft = async (notice) => {
    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete draft "${notice.title}"?`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `${API}/${notice.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setNotices((prev) =>
        prev.filter((item) => item.id !== notice.id),
      );

      setActionMessage("Draft deleted successfully.");
    } catch (err) {
      console.error("Notice deletion error:", err);

      setActionError(
        err.message || "Unable to delete draft.",
      );
    }
  };

  const getStatusStyle = (noticeStatus) => {
    switch (noticeStatus) {
      case "Published":
        return "bg-green-100 text-green-700";

      case "Draft":
        return "bg-yellow-100 text-yellow-700";

      case "Cancelled":
        return "bg-red-100 text-red-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="bg-white rounded-lg p-6 space-y-5">
      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-blue-950">
            Notices
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Create, publish, schedule, and manage university notices.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="bg-blue-950 hover:bg-blue-800 text-white text-sm px-4 py-2 rounded-lg"
        >
          + Create Notice
        </button>
      </div>

      {/* Feedback */}
      {(actionError || error) && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError || error}
        </div>
      )}

      {actionMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {actionMessage}
        </div>
      )}

      {/* Create/Edit form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="border border-gray-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-blue-950">
              {editingNotice ? "Edit Notice" : "Create Notice"}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-gray-500 hover:text-gray-800"
            >
              Close
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notice Title *
            </label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="Enter notice title..."
              className="w-full border border-gray-300 rounded-lg p-2 text-sm"
              required
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notice Message *
            </label>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write notice message..."
              className="w-full border border-gray-300 rounded-lg p-3 text-sm min-h-32"
              required
            />
          </div>

          {/* Audience and status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Audience *
              </label>

              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm"
              >
                <option value="All">All (Teachers and Students)</option>
                <option value="Students">Students</option>
                <option value="Faculty">Faculty</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notice Status
              </label>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm"
              >
                <option value="Draft">Save as Draft</option>

                <option
                  value="Published"
                  disabled={editingNotice?.status === "Published"}
                >
                  Published
                </option>
              </select>
            </div>
          </div>

          {/* Scheduling */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Scheduled Date and Time
              </label>

              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm"
              />

              <p className="text-xs text-gray-500 mt-1">
                Scheduled notices are saved as drafts.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiry Date and Time
              </label>

              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm"
              />

              <p className="text-xs text-gray-500 mt-1">
                Leave empty if the notice has no expiry.
              </p>
            </div>
          </div>

          {scheduledAt && (
            <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3">
              This notice will be saved as a Draft because a scheduled date has been selected.
            </p>
          )}

          {/* Form buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-950 hover:bg-blue-800 disabled:opacity-50 text-white text-sm px-5 py-2 rounded-lg"
            >
              {submitting
                ? "Saving..."
                : editingNotice
                  ? "Save Changes"
                  : status === "Draft" || scheduledAt
                    ? "Save Draft"
                    : "Publish Notice"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm px-5 py-2 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Notices list */}
      <div>
        <h3 className="font-semibold text-blue-950 mb-3">
          All Notices ({notices.length})
        </h3>

        {loading ? (
          <p className="text-sm text-gray-500">
            Loading notices...
          </p>
        ) : notices.length === 0 ? (
          <p className="text-sm text-gray-500">
            No notices yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className="bg-blue-50 border border-gray-200 rounded-lg p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-blue-950">
                      {notice.title}
                    </h4>

                    {notice.message && (
                      <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">
                        {notice.message}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="text-xs text-gray-600">
                        For: {notice.audience || getAudienceLabel(notice.targetAudience)}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(notice.status)}`}
                      >
                        {notice.status}
                      </span>

                      <span className="text-xs text-gray-500">
                        By: {notice.senderRole || "Admin"}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-gray-500">
                      <p>
                        Created: {formatDate(notice.createdAt)}
                      </p>

                      {notice.publishedAt && (
                        <p>
                          Published: {formatDate(notice.publishedAt)}
                        </p>
                      )}

                      {notice.scheduledAt && (
                        <p>
                          Scheduled: {formatDate(notice.scheduledAt)}
                        </p>
                      )}

                      {notice.expiresAt && (
                        <p>
                          Expires: {formatDate(notice.expiresAt)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {notice.status !== "Cancelled" && (
                      <button
                        type="button"
                        onClick={() => handleEdit(notice)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Edit
                      </button>
                    )}

                    {notice.status === "Draft" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handlePublishDraft(notice)}
                          className="text-xs font-semibold text-green-700 hover:underline"
                        >
                          Publish
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteDraft(notice)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    )}

                    {notice.status === "Published" && (
                      <button
                        type="button"
                        onClick={() => handleCancelNotice(notice)}
                        className="text-xs font-semibold text-red-700 hover:underline"
                      >
                        Cancel Notice
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminNotices;

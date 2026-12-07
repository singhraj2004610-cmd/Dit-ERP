
import { useMemo, useState } from "react";

function ManageSections({
  user,
  sections = [],
  setSections,
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [form, setForm] = useState({
    code: "",
    isActive: true,
  });

  const API = "http://localhost:5122/api/Sections";

  const filteredSections = useMemo(() => {
    const search = query.trim().toLowerCase();

    return sections.filter(
      (section) =>
        !search || section.code?.toLowerCase().includes(search),
    );
  }, [sections, query]);

  const activeCount = sections.filter((s) => s.isActive).length;
  const inactiveCount = sections.length - activeCount;

  const resetForm = () => {
    setForm({ code: "", isActive: true });
    setEditingSection(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    resetForm();
    setActionMessage("");
    setShowForm(true);
  };

  const openEditForm = (section) => {
    setEditingSection(section);

    setForm({
      code: section.code ?? "",
      isActive: section.isActive,
    });

    setActionError("");
    setActionMessage("");
    setShowForm(true);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Create or update section
  const handleSave = async (e) => {
    e.preventDefault();

    setActionError("");
    setActionMessage("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      isActive: form.isActive,
    };

    if (!payload.code) {
      setActionError("Section code is required.");
      return;
    }

    setSaving(true);

    try {
      const isEditing = Boolean(editingSection);

      const response = await fetch(
        isEditing
          ? `${API}/${editingSection.id}`
          : API,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.title ||
            `Unable to save section (${response.status}).`,
        );
      }

      if (isEditing) {
        setSections((prev) =>
          prev.map((section) =>
            section.id === editingSection.id
              ? { ...section, ...data }
              : section,
          ),
        );

        setActionMessage("Section updated successfully.");
      } else {
        setSections((prev) => [...prev, data]);

        setActionMessage("Section created successfully.");
      }

      resetForm();
    } catch (err) {
      setActionError(err.message || "Unable to save section.");
    } finally {
      setSaving(false);
    }
  };

  // Activate or deactivate section
  const handleToggleStatus = async (section) => {
    setActionError("");
    setActionMessage("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    const payload = {
      code: section.code,
      isActive: !section.isActive,
    };

    try {
      const response = await fetch(`${API}/${section.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.title ||
            `Unable to update status (${response.status}).`,
        );
      }

      setSections((prev) =>
        prev.map((s) =>
          s.id === section.id
            ? { ...s, ...data }
            : s,
        ),
      );

      setActionMessage(
        `Section ${data.isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(
        err.message || "Unable to update section status.",
      );
    }
  };

  // Delete section
  const handleDelete = async (section) => {
    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Delete section ${section.code}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const response = await fetch(`${API}/${section.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.title ||
            `Unable to delete section (${response.status}).`,
        );
      }

      setSections((prev) =>
        prev.filter((s) => s.id !== section.id),
      );

      setActionMessage("Section deleted successfully.");
    } catch (err) {
      setActionError(
        err.message || "Unable to delete section.",
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Section Management
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Create, update, and manage academic sections.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          + Add Section
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Total Sections
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-800">
            {sections.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Active Sections
          </p>

          <p className="mt-2 text-2xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Inactive Sections
          </p>

          <p className="mt-2 text-2xl font-bold text-red-600">
            {inactiveCount}
          </p>
        </div>
      </div>

      {/* Feedback */}
      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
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
          className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">
              {editingSection
                ? "Edit Section"
                : "Create Section"}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Section Code *
            </label>

            <input
              name="code"
              value={form.code}
              onChange={handleFormChange}
              required
              maxLength={20}
              placeholder="e.g. CSE-A"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase outline-none focus:border-blue-500"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleFormChange}
              className="h-4 w-4"
            />

            Section is active
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingSection
                  ? "Save Changes"
                  : "Create Section"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="rounded-xl border bg-white p-4 shadow-sm">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by section code..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
        />
      </div>

      {/* Sections table */}
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-slate-500">
            Loading sections...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-red-600">
            {error}
          </p>
        ) : filteredSections.length === 0 ? (
          <p className="p-6 text-center text-slate-500">
            No sections found.
          </p>
        ) : (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-4">Section Code</th>
                <th className="p-4">Students</th>
                <th className="p-4">Class Assignments</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filteredSections.map((section) => (
                <tr
                  key={section.id}
                  className="hover:bg-slate-50"
                >
                  <td className="p-4 font-semibold text-slate-800">
                    {section.code}
                  </td>

                  <td className="p-4 text-slate-700">
                    {section.studentCount}
                  </td>

                  <td className="p-4 text-slate-700">
                    {section.classAssignmentCount}
                  </td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        section.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {section.isActive
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </td>

                  <td className="space-y-2 p-4">
                    <button
                      onClick={() => openEditForm(section)}
                      className="block text-sm font-medium text-blue-700 hover:underline"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleToggleStatus(section)}
                      className="block text-sm font-medium text-amber-700 hover:underline"
                    >
                      {section.isActive
                        ? "Deactivate"
                        : "Activate"}
                    </button>

                    <button
                      onClick={() => handleDelete(section)}
                      className="block text-sm font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ManageSections;

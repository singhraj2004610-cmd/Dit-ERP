
import { useMemo, useState } from "react";

function ManagePrograms({
  user,
  programs = [],
  setPrograms,
  departments = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [form, setForm] = useState({
    code: "",
    name: "",
    departmentId: "",
    durationYears: 4,
    isActive: true,
  });

  const filteredPrograms = useMemo(() => {
    const search = query.trim().toLowerCase();

    return programs.filter(
      (program) =>
        !search ||
        program.code?.toLowerCase().includes(search) ||
        program.name?.toLowerCase().includes(search) ||
        program.departmentName?.toLowerCase().includes(search),
    );
  }, [programs, query]);

  const activeCount = programs.filter((p) => p.isActive).length;
  const inactiveCount = programs.length - activeCount;

  const resetForm = () => {
    setForm({
      code: "",
      name: "",
      departmentId: "",
      durationYears: 4,
      isActive: true,
    });
    setEditingProgram(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (program) => {
    setEditingProgram(program);
    setForm({
      code: program.code ?? "",
      name: program.name ?? "",
      departmentId: String(program.departmentId ?? ""),
      durationYears: program.durationYears ?? 4,
      isActive: program.isActive,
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
      name: form.name.trim(),
      departmentId: Number(form.departmentId),
      durationYears: Number(form.durationYears),
      isActive: form.isActive,
    };

    if (!payload.code || !payload.name || !payload.departmentId) {
      setActionError("Please complete all required fields.");
      return;
    }

    if (
      !Number.isInteger(payload.durationYears) ||
      payload.durationYears < 1 ||
      payload.durationYears > 10
    ) {
      setActionError("Duration must be between 1 and 10 years.");
      return;
    }

    setSaving(true);

    try {
      const isEditing = Boolean(editingProgram);

      const response = await fetch(
        isEditing
          ? `http://localhost:5122/api/Programs/${editingProgram.id}`
          : "http://localhost:5122/api/Programs",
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
            `Unable to save program (${response.status}).`,
        );
      }

      if (isEditing) {
        const department = departments.find(
          (d) => Number(d.id) === payload.departmentId,
        );

        setPrograms((prev) =>
          prev.map((p) =>
            p.id === editingProgram.id
              ? {
                  ...p,
                  ...payload,
                  departmentName: department?.name ?? p.departmentName,
                }
              : p,
          ),
        );

        setActionMessage("Program updated successfully.");
      } else {
        setPrograms((prev) => [...prev, data]);
        setActionMessage("Program created successfully.");
      }

      resetForm();
    } catch (err) {
      setActionError(err.message || "Unable to save program.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (program) => {
    setActionError("");
    setActionMessage("");

    try {
      const payload = {
        code: program.code,
        name: program.name,
        departmentId: program.departmentId,
        durationYears: program.durationYears,
        isActive: !program.isActive,
      };

      const response = await fetch(
        `http://localhost:5122/api/Programs/${program.id}`,
        {
          method: "PUT",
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
            `Unable to update program (${response.status}).`,
        );
      }

      setPrograms((prev) =>
        prev.map((p) =>
          p.id === program.id
            ? { ...p, isActive: payload.isActive }
            : p,
        ),
      );

      setActionMessage(
        `Program ${payload.isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to update program status.");
    }
  };

  const handleDelete = async (program) => {
    const confirmed = window.confirm(
      `Delete ${program.name} (${program.code})? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `http://localhost:5122/api/Programs/${program.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.title ||
            `Unable to delete program (${response.status}).`,
        );
      }

      setPrograms((prev) => prev.filter((p) => p.id !== program.id));

      setActionMessage("Program deleted successfully.");
    } catch (err) {
      setActionError(err.message || "Unable to delete program.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Program Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage academic programs, departments, and program duration.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          + Add Program
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Programs</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {programs.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Programs</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Inactive Programs</p>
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
              {editingProgram ? "Edit Program" : "Create Program"}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Program Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleFormChange}
                required
                maxLength={150}
                placeholder="e.g. Bachelor of Technology"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Program Code *
              </label>
              <input
                name="code"
                value={form.code}
                onChange={handleFormChange}
                required
                maxLength={20}
                placeholder="e.g. BTECH"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Department *
              </label>
              <select
                name="departmentId"
                value={form.departmentId}
                onChange={handleFormChange}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-500"
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name} ({department.code})
                  </option>
                ))}
              </select>

              {departments.length === 0 && (
                <p className="mt-1 text-xs text-amber-600">
                  No active departments available.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Duration (Years) *
              </label>
              <input
                type="number"
                name="durationYears"
                value={form.durationYears}
                onChange={handleFormChange}
                min="1"
                max="10"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleFormChange}
              className="h-4 w-4"
            />
            Program is active
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || departments.length === 0}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingProgram
                  ? "Save Changes"
                  : "Create Program"}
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
          placeholder="Search by program name, code, or department..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
        />
      </div>

      {/* Programs table */}
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-slate-500">
            Loading programs...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-red-600">{error}</p>
        ) : filteredPrograms.length === 0 ? (
          <p className="p-6 text-center text-slate-500">
            No programs found.
          </p>
        ) : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-4">Program</th>
                <th className="p-4">Code</th>
                <th className="p-4">Department</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filteredPrograms.map((program) => (
                <tr key={program.id} className="hover:bg-slate-50">
                  <td className="p-4 font-semibold text-slate-800">
                    {program.name}
                  </td>

                  <td className="p-4 font-medium text-slate-700">
                    {program.code}
                  </td>

                  <td className="p-4 text-slate-700">
                    {program.departmentName}
                  </td>

                  <td className="p-4 text-slate-700">
                    {program.durationYears} years
                  </td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        program.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {program.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="space-y-2 p-4">
                    <button
                      onClick={() => openEditForm(program)}
                      className="block text-sm font-medium text-blue-700 hover:underline"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleToggleStatus(program)}
                      className="block text-sm font-medium text-amber-700 hover:underline"
                    >
                      {program.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      onClick={() => handleDelete(program)}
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

export default ManagePrograms;

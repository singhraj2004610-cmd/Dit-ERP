import { useMemo, useState } from "react";

function ManageSpecializations({
  user,
  programs = [],
  specializations = [],
  setSpecializations,
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingSpecialization, setEditingSpecialization] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [form, setForm] = useState({
    programId: "",
    code: "",
    name: "",
    isActive: true,
  });

  const filteredSpecializations = useMemo(() => {
    const search = query.trim().toLowerCase();

    return specializations.filter((item) => {
      const matchesProgram =
        !programFilter || Number(item.programId) === Number(programFilter);

      const matchesSearch =
        !search ||
        item.code?.toLowerCase().includes(search) ||
        item.name?.toLowerCase().includes(search) ||
        item.programName?.toLowerCase().includes(search) ||
        item.departmentName?.toLowerCase().includes(search);

      return matchesProgram && matchesSearch;
    });
  }, [specializations, query, programFilter]);

  const activeCount = specializations.filter((item) => item.isActive).length;
  const inactiveCount = specializations.length - activeCount;

  const resetForm = () => {
    setForm({
      programId: "",
      code: "",
      name: "",
      isActive: true,
    });
    setEditingSpecialization(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingSpecialization(item);
    setForm({
      programId: String(item.programId ?? ""),
      code: item.code ?? "",
      name: item.name ?? "",
      isActive: item.isActive,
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
      programId: Number(form.programId),
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      isActive: form.isActive,
    };

    if (!payload.programId || !payload.code || !payload.name) {
      setActionError("Please complete all required fields.");
      return;
    }

    setSaving(true);

    try {
      const isEditing = Boolean(editingSpecialization);

      const response = await fetch(
        isEditing
          ? `http://localhost:5122/api/Specializations/${editingSpecialization.id}`
          : "http://localhost:5122/api/Specializations",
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
            `Unable to save specialization (${response.status}).`,
        );
      }

      if (isEditing) {
        setSpecializations((prev) =>
          prev.map((item) =>
            item.id === editingSpecialization.id ? data : item,
          ),
        );
        setActionMessage("Specialization updated successfully.");
      } else {
        setSpecializations((prev) => [...prev, data]);
        setActionMessage("Specialization created successfully.");
      }

      resetForm();
    } catch (err) {
      setActionError(err.message || "Unable to save specialization.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    setActionError("");
    setActionMessage("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    try {
      const payload = {
        programId: item.programId,
        code: item.code,
        name: item.name,
        isActive: !item.isActive,
      };

      const response = await fetch(
        `http://localhost:5122/api/Specializations/${item.id}`,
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
            `Unable to update specialization (${response.status}).`,
        );
      }

      setSpecializations((prev) =>
        prev.map((current) => (current.id === item.id ? data : current)),
      );

      setActionMessage(
        `Specialization ${payload.isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to update specialization status.");
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Delete ${item.name} (${item.code})? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `http://localhost:5122/api/Specializations/${item.id}`,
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
            `Unable to delete specialization (${response.status}).`,
        );
      }

      setSpecializations((prev) =>
        prev.filter((current) => current.id !== item.id),
      );

      setActionMessage("Specialization deleted successfully.");
    } catch (err) {
      setActionError(err.message || "Unable to delete specialization.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Specialization Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage program-specific specializations for students
            from Semester 5 onward.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          + Add Specialization
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Specializations</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {specializations.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Specializations</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Inactive Specializations</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {inactiveCount}
          </p>
        </div>
      </div>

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

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">
              {editingSpecialization
                ? "Edit Specialization"
                : "Create Specialization"}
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
                Program *
              </label>
              <select
                name="programId"
                value={form.programId}
                onChange={handleFormChange}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-500"
              >
                <option value="">Select Program</option>
                {programs.map((program) => (
                  <option
                    key={program.id}
                    value={program.id}
                    disabled={!program.isActive}
                  >
                    {program.name} ({program.code})
                    {!program.isActive ? " - Inactive" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Specialization Code *
              </label>
              <input
                name="code"
                value={form.code}
                onChange={handleFormChange}
                required
                maxLength={20}
                placeholder="e.g. DS"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase outline-none focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Specialization Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleFormChange}
                required
                maxLength={150}
                placeholder="e.g. Data Science and Analytics"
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
            Specialization is active
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || programs.filter((p) => p.isActive).length === 0}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingSpecialization
                  ? "Save Changes"
                  : "Create Specialization"}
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

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm md:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by specialization, code, program, or department..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
        />

        <select
          value={programFilter}
          onChange={(e) => setProgramFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-500 md:min-w-64"
        >
          <option value="">All Programs</option>
          {programs.map((program) => (
            <option key={program.id} value={program.id}>
              {program.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-slate-500">
            Loading specializations...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-red-600">{error}</p>
        ) : filteredSpecializations.length === 0 ? (
          <p className="p-6 text-center text-slate-500">
            No specializations found.
          </p>
        ) : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-4">Specialization</th>
                <th className="p-4">Code</th>
                <th className="p-4">Program</th>
                <th className="p-4">Department</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filteredSpecializations.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-4 font-semibold text-slate-800">
                    {item.name}
                  </td>
                  <td className="p-4 font-medium text-slate-700">
                    {item.code}
                  </td>
                  <td className="p-4 text-slate-700">
                    {item.programName}
                  </td>
                  <td className="p-4 text-slate-700">
                    {item.departmentName}
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        item.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="space-y-2 p-4">
                    <button
                      onClick={() => openEditForm(item)}
                      className="block text-sm font-medium text-blue-700 hover:underline"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleToggleStatus(item)}
                      className="block text-sm font-medium text-amber-700 hover:underline"
                    >
                      {item.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      onClick={() => handleDelete(item)}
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

export default ManageSpecializations;

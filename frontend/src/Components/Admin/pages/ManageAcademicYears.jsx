
import { useMemo, useState } from "react";

function ManageAcademicYears({
  user,
  academicYears = [],
  setAcademicYears,
  loading = false,
  error = "",
}) {
  const emptyForm = {
    name: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    isActive: true,
  };

  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingYear, setEditingYear] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const token = user?.token;

  const visibleYears = useMemo(() => {
    const q = query.trim().toLowerCase();

    return academicYears.filter((year) =>
      [
        year.name,
        year.startDate,
        year.endDate,
        year.isCurrent ? "current" : "",
        year.isActive ? "active" : "inactive",
      ].some((value) => String(value ?? "").toLowerCase().includes(q))
    );
  }, [academicYears, query]);

  const closeForm = () => {
    setShowForm(false);
    setEditingYear(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingYear(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (year) => {
    setEditingYear(year);
    setForm({
      name: year.name ?? "",
      startDate: year.startDate?.slice(0, 10) ?? "",
      endDate: year.endDate?.slice(0, 10) ?? "",
      isCurrent: year.isCurrent ?? false,
      isActive: year.isActive ?? true,
    });
    setFormError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setFormError("End date must be after the start date.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      isCurrent: form.isCurrent,
      isActive: form.isActive,
    };

    try {
      const response = await fetch(
        editingYear
          ? `http://localhost:5122/api/AcademicYears/${editingYear.id}`
          : "http://localhost:5122/api/AcademicYears",
        {
          method: editingYear ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save academic year.");
      }

      const savedYear = await response.json();

      setAcademicYears((prev) =>
        editingYear
          ? prev.map((year) =>
              year.id === editingYear.id ? savedYear : year
            )
          : [...prev, savedYear]
      );

      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (year) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete academic year "${year.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/AcademicYears/${year.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to delete academic year.");
      }

      setAcademicYears((prev) =>
        prev.filter((item) => item.id !== year.id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete academic year.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Academic Year Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage university academic years.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          + Add Academic Year
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search academic year..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500 sm:max-w-md"
          />

          <span className="text-sm text-slate-500">
            {visibleYears.length} academic year(s)
          </span>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading academic years...
          </p>
        ) : visibleYears.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No academic years found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Start Date</th>
                  <th className="px-4 py-3">End Date</th>
                  <th className="px-4 py-3">Terms</th>
                  <th className="px-4 py-3">Current</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleYears.map((year) => (
                  <tr key={year.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {year.name}
                    </td>
                    <td className="px-4 py-3">{year.startDate?.slice(0, 10)}</td>
                    <td className="px-4 py-3">{year.endDate?.slice(0, 10)}</td>
                    <td className="px-4 py-3">{year.termCount ?? 0}</td>
                    <td className="px-4 py-3">
                      {year.isCurrent ? (
                        <span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">
                          Current
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          year.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {year.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEditForm(year)}
                        className="mr-3 font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(year)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingYear ? "Edit Academic Year" : "Add Academic Year"}
              </h3>
              <button
                onClick={closeForm}
                className="text-2xl text-slate-400 hover:text-slate-700"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Academic Year Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={20}
                  placeholder="e.g. 2026-2027"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Start Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    End Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    required
                    min={form.startDate || undefined}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isCurrent"
                  checked={form.isCurrent}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Set as current academic year
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Active academic year
              </label>

              {formError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingYear
                      ? "Update Academic Year"
                      : "Create Academic Year"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageAcademicYears;

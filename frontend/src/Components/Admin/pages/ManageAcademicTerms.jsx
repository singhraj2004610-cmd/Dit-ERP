
import { useMemo, useState } from "react";

function ManageAcademicTerms({
  user,
  academicTerms = [],
  setAcademicTerms,
  academicYears = [],
  loading = false,
  error = "",
}) {
  const emptyForm = {
    name: "",
    termType: "",
    academicYearId: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    isActive: true,
  };

  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const token = user?.token;

  const selectedYear = useMemo(
    () =>
      academicYears.find(
        (year) => String(year.id) === String(form.academicYearId)
      ),
    [academicYears, form.academicYearId]
  );

  const visibleTerms = useMemo(() => {
    const q = query.trim().toLowerCase();

    return academicTerms.filter((term) => {
      const matchesYear =
        !yearFilter ||
        String(term.academicYearId) === String(yearFilter);

      const matchesSearch = [
        term.name,
        term.termType,
        term.academicYearName,
        term.startDate,
        term.endDate,
        term.isCurrent ? "current" : "",
        term.isActive ? "active" : "inactive",
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(q)
      );

      return matchesYear && matchesSearch;
    });
  }, [academicTerms, query, yearFilter]);

  const closeForm = () => {
    setShowForm(false);
    setEditingTerm(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingTerm(null);

    setForm({
      ...emptyForm,
      academicYearId: academicYears.length
        ? String(
            academicYears.find((year) => year.isCurrent)?.id ??
              academicYears[0].id
          )
        : "",
    });

    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (term) => {
    setEditingTerm(term);

    setForm({
      name: term.name ?? "",
      termType: term.termType ?? "",
      academicYearId: String(term.academicYearId ?? ""),
      startDate: term.startDate?.slice(0, 10) ?? "",
      endDate: term.endDate?.slice(0, 10) ?? "",
      isCurrent: term.isCurrent ?? false,
      isActive: term.isActive ?? true,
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

    if (name === "academicYearId") {
      setForm((prev) => ({
        ...prev,
        academicYearId: value,
        startDate: "",
        endDate: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    if (!form.academicYearId) {
      setFormError("Please select an academic year.");
      setSaving(false);
      return;
    }

    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setFormError("End date must be after the start date.");
      setSaving(false);
      return;
    }

    if (
      selectedYear &&
      (form.startDate < selectedYear.startDate?.slice(0, 10) ||
        form.endDate > selectedYear.endDate?.slice(0, 10))
    ) {
      setFormError(
        "Term dates must fall within the selected academic year."
      );
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      termType: form.termType.trim(),
      academicYearId: Number(form.academicYearId),
      startDate: form.startDate,
      endDate: form.endDate,
      isCurrent: form.isCurrent,
      isActive: form.isActive,
    };

    try {
      const response = await fetch(
        editingTerm
          ? `http://localhost:5122/api/AcademicTerms/${editingTerm.id}`
          : "http://localhost:5122/api/AcademicTerms",
        {
          method: editingTerm ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save academic term.");
      }

      const savedTerm = await response.json();

      setAcademicTerms((prev) =>
        editingTerm
          ? prev.map((term) =>
              term.id === editingTerm.id ? savedTerm : term
            )
          : [...prev, savedTerm]
      );

      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (term) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete academic term "${term.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/AcademicTerms/${term.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to delete academic term.");
      }

      setAcademicTerms((prev) =>
        prev.filter((item) => item.id !== term.id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete academic term.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Academic Term Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage semesters and terms under academic years.
          </p>
        </div>

        <button
          onClick={openAddForm}
          disabled={academicYears.length === 0}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Academic Term
        </button>
      </div>

      {academicYears.length === 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          Create an academic year before adding academic terms.
        </p>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search academic terms..."
              className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500 sm:max-w-md"
            />

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name}
                </option>
              ))}
            </select>
          </div>

          <span className="text-sm text-slate-500">
            {visibleTerms.length} academic term(s)
          </span>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading academic terms...
          </p>
        ) : visibleTerms.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No academic terms found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Term Name</th>
                  <th className="px-4 py-3">Term Type</th>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Start Date</th>
                  <th className="px-4 py-3">End Date</th>
                  <th className="px-4 py-3">Classes</th>
                  <th className="px-4 py-3">Current</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleTerms.map((term) => (
                  <tr key={term.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {term.name}
                    </td>

                    <td className="px-4 py-3">
                      {term.termType}
                    </td>

                    <td className="px-4 py-3">
                      {term.academicYearName}
                    </td>

                    <td className="px-4 py-3">
                      {term.startDate?.slice(0, 10)}
                    </td>

                    <td className="px-4 py-3">
                      {term.endDate?.slice(0, 10)}
                    </td>

                    <td className="px-4 py-3">
                      {term.classAssignmentCount ?? 0}
                    </td>

                    <td className="px-4 py-3">
                      {term.isCurrent ? (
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
                          term.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {term.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEditForm(term)}
                        className="mr-3 font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(term)}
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
                {editingTerm ? "Edit Academic Term" : "Add Academic Term"}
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
                  Academic Year
                </label>

                <select
                  name="academicYearId"
                  value={form.academicYearId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Academic Year</option>

                  {academicYears.map((year) => (
                    <option key={year.id} value={year.id}>
                      {year.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Term Name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={50}
                  placeholder="e.g. First Semester"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Term Type
                </label>

                <input
                  name="termType"
                  value={form.termType}
                  onChange={handleChange}
                  required
                  maxLength={20}
                  placeholder="e.g. Semester 1"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Use a unique term type within each academic year.
                </p>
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
                    min={selectedYear?.startDate?.slice(0, 10)}
                    max={selectedYear?.endDate?.slice(0, 10)}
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
                    min={
                      form.startDate ||
                      selectedYear?.startDate?.slice(0, 10)
                    }
                    max={selectedYear?.endDate?.slice(0, 10)}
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
                Set as current academic term
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Active academic term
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
                    : editingTerm
                      ? "Update Academic Term"
                      : "Create Academic Term"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageAcademicTerms;

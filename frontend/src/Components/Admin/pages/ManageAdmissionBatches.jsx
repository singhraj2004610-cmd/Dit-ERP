
import { useMemo, useState } from "react";

function ManageAdmissionBatches({
  user,
  batches = [],
  setBatches,
  programs = [],
  curricula = [],
  loading = false,
  error = "",
}) {
  const emptyForm = {
    name: "",
    programId: "",
    curriculumId: "",
    admissionYear: new Date().getFullYear(),
    startDate: "",
    expectedGraduationDate: "",
    isActive: true,
  };

  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const token = user?.token;

  const availableCurricula = useMemo(
    () =>
      curricula.filter(
        (curriculum) =>
          String(curriculum.programId) === String(form.programId)
      ),
    [curricula, form.programId]
  );

  const visibleBatches = useMemo(() => {
    const q = query.trim().toLowerCase();

    return batches.filter((batch) =>
      [
        batch.name,
        batch.programName,
        batch.curriculumName,
        String(batch.admissionYear),
      ].some((value) => String(value ?? "").toLowerCase().includes(q))
    );
  }, [batches, query]);

  const closeForm = () => {
    setShowForm(false);
    setEditingBatch(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingBatch(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (batch) => {
    setEditingBatch(batch);
    setForm({
      name: batch.name ?? "",
      programId: String(batch.programId ?? ""),
      curriculumId: String(batch.curriculumId ?? ""),
      admissionYear: batch.admissionYear ?? new Date().getFullYear(),
      startDate: batch.startDate?.slice(0, 10) ?? "",
      expectedGraduationDate:
        batch.expectedGraduationDate?.slice(0, 10) ?? "",
      isActive: batch.isActive ?? true,
    });
    setFormError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => {
      const updated = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };

      if (name === "programId") {
        updated.curriculumId = "";
      }

      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    if (new Date(form.expectedGraduationDate) <= new Date(form.startDate)) {
      setFormError("Expected graduation date must be after the start date.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      programId: Number(form.programId),
      curriculumId: Number(form.curriculumId),
      admissionYear: Number(form.admissionYear),
      startDate: form.startDate,
      expectedGraduationDate: form.expectedGraduationDate,
      isActive: form.isActive,
    };

    try {
      const response = await fetch(
        editingBatch
          ? `http://localhost:5122/api/AdmissionBatches/${editingBatch.id}`
          : "http://localhost:5122/api/AdmissionBatches",
        {
          method: editingBatch ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save admission batch.");
      }

      const savedBatch = await response.json();

      setBatches((prev) =>
        editingBatch
          ? prev.map((batch) =>
              batch.id === editingBatch.id ? savedBatch : batch
            )
          : [...prev, savedBatch]
      );

      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (batch) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete admission batch "${batch.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/AdmissionBatches/${batch.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to delete admission batch.");
      }

      setBatches((prev) =>
        prev.filter((item) => item.id !== batch.id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete admission batch.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Admission Batch Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage student admission batches.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          + Add Admission Batch
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search batch, program or curriculum..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500 sm:max-w-md"
          />

          <span className="text-sm text-slate-500">
            {visibleBatches.length} batch(es)
          </span>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading admission batches...
          </p>
        ) : visibleBatches.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No admission batches found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Curriculum</th>
                  <th className="px-4 py-3">Admission Year</th>
                  <th className="px-4 py-3">Students</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleBatches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {batch.name}
                    </td>
                    <td className="px-4 py-3">{batch.programName}</td>
                    <td className="px-4 py-3">{batch.curriculumName}</td>
                    <td className="px-4 py-3">{batch.admissionYear}</td>
                    <td className="px-4 py-3">{batch.studentCount ?? 0}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          batch.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {batch.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEditForm(batch)}
                        className="mr-3 font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(batch)}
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
                {editingBatch ? "Edit Admission Batch" : "Add Admission Batch"}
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
                  Batch Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  placeholder="e.g. B.Tech CSE 2026"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Program
                </label>
                <select
                  name="programId"
                  value={form.programId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Program</option>
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name} ({program.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Curriculum
                </label>
                <select
                  name="curriculumId"
                  value={form.curriculumId}
                  onChange={handleChange}
                  required
                  disabled={!form.programId}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                >
                  <option value="">Select Curriculum</option>
                  {availableCurricula.map((curriculum) => (
                    <option key={curriculum.id} value={curriculum.id}>
                      {curriculum.name} ({curriculum.version})
                    </option>
                  ))}
                </select>
                {form.programId && availableCurricula.length === 0 && (
                  <p className="mt-1 text-xs text-amber-600">
                    No curricula are available for this program.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Admission Year
                </label>
                <input
                  type="number"
                  name="admissionYear"
                  min="2000"
                  max="2100"
                  value={form.admissionYear}
                  onChange={handleChange}
                  required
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
                    Expected Graduation
                  </label>
                  <input
                    type="date"
                    name="expectedGraduationDate"
                    value={form.expectedGraduationDate}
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
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Active batch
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
                  disabled={saving || availableCurricula.length === 0}
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingBatch
                      ? "Update Batch"
                      : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageAdmissionBatches;


import { useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  Layers,
  GraduationCap,
  CalendarDays,
} from "lucide-react";

const API_BASE = "http://localhost:5122/api";

function ManageCurricula({
  user,
  curricula = [],
  setCurricula,
  programs = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingCurriculum, setEditingCurriculum] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    version: "",
    programId: "",
    effectiveFrom: "",
    isActive: true,
  });

//   const activePrograms = useMemo(
//     () => programs.filter((program) => program.isActive),
//     [programs],
//   );
const activePrograms = programs;

  const filteredCurricula = useMemo(() => {
    const search = query.trim().toLowerCase();

    return curricula.filter((curriculum) => {
      return (
        !search ||
        curriculum.name?.toLowerCase().includes(search) ||
        curriculum.version?.toLowerCase().includes(search) ||
        curriculum.programName?.toLowerCase().includes(search)
      );
    });
  }, [curricula, query]);

  const totalCurricula = curricula.length;
  const activeCurricula = curricula.filter((c) => c.isActive).length;
  const inactiveCurricula = totalCurricula - activeCurricula;

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${user?.token}`,
  });

  const getErrorMessage = async (response) => {
    try {
      const data = await response.json();
      return data.message || data.title || "Something went wrong.";
    } catch {
      return `Request failed with status ${response.status}.`;
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      version: "",
      programId: "",
      effectiveFrom: "",
      isActive: true,
    });
    setEditingCurriculum(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    setActionError("");
    setActionMessage("");
    setEditingCurriculum(null);

    setForm({
      name: "",
      version: "",
      programId: "",
      effectiveFrom: "",
      isActive: true,
    });

    setShowForm(true);
  };

  const openEditForm = (curriculum) => {
    setActionError("");
    setActionMessage("");
    setEditingCurriculum(curriculum);

    setForm({
      name: curriculum.name || "",
      version: curriculum.version || "",
      programId: String(curriculum.programId || ""),
      effectiveFrom: curriculum.effectiveFrom?.slice(0, 10) || "",
      isActive: curriculum.isActive,
    });

    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setActionError("");
    setActionMessage("");

    if (!form.programId) {
      setActionError("Please select a program.");
      return;
    }

    if (!form.effectiveFrom) {
      setActionError("Please select an effective date.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      version: form.version.trim(),
      programId: Number(form.programId),
      effectiveFrom: form.effectiveFrom,
      isActive: form.isActive,
    };

    if (!payload.name || !payload.version) {
      setActionError("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);

      const isEditing = Boolean(editingCurriculum);

      const url = isEditing
        ? `${API_BASE}/Curricula/${editingCurriculum.id}`
        : `${API_BASE}/Curricula`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const selectedProgram = programs.find(
        (p) => p.id === Number(form.programId),
      );

      if (isEditing) {
        setCurricula((previous) =>
          previous.map((item) =>
            item.id === editingCurriculum.id
              ? {
                  ...item,
                  ...payload,
                  programName: selectedProgram?.name || item.programName,
                }
              : item,
          ),
        );

        setActionMessage("Curriculum updated successfully.");
      } else {
        const created = await response.json();

        setCurricula((previous) => [
          created,
          ...previous,
        ]);

        setActionMessage("Curriculum created successfully.");
      }

      resetForm();
    } catch (err) {
      setActionError(err.message || "Unable to save curriculum.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (curriculum) => {
    setActionError("");
    setActionMessage("");

    try {
      const payload = {
        name: curriculum.name,
        version: curriculum.version,
        programId: curriculum.programId,
        effectiveFrom: curriculum.effectiveFrom?.slice(0, 10),
        isActive: !curriculum.isActive,
      };

      const response = await fetch(
        `${API_BASE}/Curricula/${curriculum.id}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setCurricula((previous) =>
        previous.map((item) =>
          item.id === curriculum.id
            ? { ...item, isActive: payload.isActive }
            : item,
        ),
      );

      setActionMessage(
        `Curriculum ${payload.isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to update curriculum status.");
    }
  };

  const handleDelete = async (curriculum) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${curriculum.name}" (${curriculum.version})?`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      setDeletingId(curriculum.id);

      const response = await fetch(
        `${API_BASE}/Curricula/${curriculum.id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        },
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setCurricula((previous) =>
        previous.filter((item) => item.id !== curriculum.id),
      );

      setActionMessage("Curriculum deleted successfully.");
    } catch (err) {
      setActionError(err.message || "Unable to delete curriculum.");
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800">
              Curriculum Management
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage academic curricula and their program associations.
          </p>
        </div>

        {/* <button
          onClick={openCreateForm}
          disabled={activePrograms.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Add Curriculum
        </button> */}
        <button
  onClick={openCreateForm}
  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
>
  <Plus size={18} />
  Add Curriculum
</button>
      </div>

      {/* Messages */}
      {actionMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {actionMessage}
          <button
            onClick={() => setActionMessage("")}
            className="ml-auto"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {(actionError || error) && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <XCircle size={18} />
          {actionError || error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Curricula</p>
            <Layers className="text-blue-600" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            {totalCurricula}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Active Curricula</p>
            <CheckCircle2 className="text-green-600" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {activeCurricula}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Inactive Curricula</p>
            <XCircle className="text-red-500" size={22} />
          </div>
          <p className="mt-2 text-3xl font-bold text-red-500">
            {inactiveCurricula}
          </p>
        </div>
      </div>

      {/* Curriculum Form */}
      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              {editingCurriculum ? "Edit Curriculum" : "Create Curriculum"}
            </h2>

            <button
              onClick={resetForm}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Curriculum Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. B.Tech CSE Curriculum"
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Version *
                </label>
                <input
                  name="version"
                  value={form.version}
                  onChange={handleChange}
                  placeholder="e.g. 2026-V1"
                  maxLength={30}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Program *
                </label>
                <select
                  name="programId"
                  value={form.programId}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Program</option>
                  {activePrograms.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name} ({program.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Effective From *
                </label>
              <input
  type="date"
  name="effectiveFrom"
  value={form.effectiveFrom}
  onChange={handleChange}
  min="2000-01-01"
  required
  className={inputClass}
/>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={handleChange}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Active Curriculum
            </label>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingCurriculum
                    ? "Update Curriculum"
                    : "Save Curriculum"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by curriculum, version, or program..."
            className={`${inputClass} pl-10`}
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">
            Curriculum Records
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredCurricula.length} curriculum(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading curricula...
          </div>
        ) : filteredCurricula.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto mb-3 text-slate-300" size={36} />
            <p className="font-medium text-slate-700">
              No curricula found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create a curriculum or change your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Curriculum</th>
                  <th className="px-5 py-3">Program</th>
                  <th className="px-5 py-3">Effective From</th>
                  <th className="px-5 py-3">Courses</th>
                  <th className="px-5 py-3">Admission Batches</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredCurricula.map((curriculum) => (
                  <tr
                    key={curriculum.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">
                        {curriculum.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Version: {curriculum.version}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-slate-700">
                        <GraduationCap
                          size={17}
                          className="text-blue-500"
                        />
                        {curriculum.programName}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <div className="flex items-center gap-2">
                        <CalendarDays size={15} className="text-slate-400" />
                        {curriculum.effectiveFrom
                          ? new Date(
                              `${curriculum.effectiveFrom.slice(0, 10)}T00:00:00`,
                            ).toLocaleDateString()
                          : "—"}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {curriculum.courseCount ?? 0}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {curriculum.admissionBatchCount ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          curriculum.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {curriculum.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditForm(curriculum)}
                          title="Edit curriculum"
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => handleToggleStatus(curriculum)}
                          title={
                            curriculum.isActive ? "Deactivate" : "Activate"
                          }
                          className={`rounded-lg p-2 ${
                            curriculum.isActive
                              ? "text-orange-600 hover:bg-orange-50"
                              : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {curriculum.isActive ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle2 size={17} />
                          )}
                        </button>

                        <button
                          onClick={() => handleDelete(curriculum)}
                          disabled={
                            deletingId === curriculum.id ||
                            curriculum.admissionBatchCount > 0 ||
                            curriculum.courseCount > 0
                          }
                          title={
                            curriculum.admissionBatchCount > 0 ||
                            curriculum.courseCount > 0
                              ? "Curriculum is in use and cannot be deleted"
                              : "Delete curriculum"
                          }
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageCurricula;

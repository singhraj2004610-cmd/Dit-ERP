import { useMemo, useState } from "react";

function ManageDepartments({
  user,
  departments = [],
  setDepartments,
  faculty = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [updatingHodId, setUpdatingHodId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [form, setForm] = useState({
    departmentName: "",
    departmentCode: "",
    description: "",
    isActive: true,
  });

  const [hodSelections, setHodSelections] = useState({});

  const filteredDepartments = useMemo(() => {
    const search = query.trim().toLowerCase();

    return departments.filter(
      (department) =>
        !search ||
        department.departmentName?.toLowerCase().includes(search) ||
        department.departmentCode?.toLowerCase().includes(search) ||
        department.hodTeacherName?.toLowerCase().includes(search),
    );
  }, [departments, query]);

  const activeCount = departments.filter((d) => d.isActive).length;
  const inactiveCount = departments.length - activeCount;

  const resetForm = () => {
    setForm({
      departmentName: "",
      departmentCode: "",
      description: "",
      isActive: true,
    });
    setEditingDepartment(null);
    setShowForm(false);
    setActionError("");
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (department) => {
    setEditingDepartment(department);
    setForm({
      departmentName: department.departmentName ?? "",
      departmentCode: department.departmentCode ?? "",
      description: department.description ?? "",
      isActive: department.isActive,
    });
    setActionError("");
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
      departmentName: form.departmentName.trim(),
      departmentCode: form.departmentCode.trim().toUpperCase(),
      description: form.description.trim() || null,
      isActive: form.isActive,
    };

    if (!payload.departmentName || !payload.departmentCode) {
      setActionError("Department name and code are required.");
      return;
    }

    setSaving(true);

    try {
      const isEditing = Boolean(editingDepartment);

//       console.log("Logged-in user:", user);
// console.log("JWT token:", user?.token);

      const response = await fetch(
        isEditing
          ? `http://localhost:5122/api/Departments/${editingDepartment.departmentId}`
          : "http://localhost:5122/api/Departments",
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
            `Unable to save department (${response.status}).`,
        );
      }

      if (isEditing) {
        setDepartments((prev) =>
          prev.map((d) =>
            d.departmentId === department.departmentId ? { ...d, ...data } : d,
          ),
        );

        setActionMessage("Department updated successfully.");
      } else {
        setDepartments((prev) => [...prev, data]);

        setActionMessage("Department created successfully.");
      }

      resetForm();
    } catch (err) {
      setActionError(err.message || "Unable to save department.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (department) => {
    setActionError("");
    setActionMessage("");

    const payload = {
      departmentName: department.departmentName,
      departmentCode: department.departmentCode,
      description: department.description ?? "",
      isActive: !department.isActive,
    };

    try {
      const response = await fetch(
        `http://localhost:5122/api/Departments/${department.departmentId}`,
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
          data.message || `Unable to update status (${response.status}).`,
        );
      }

      setDepartments((prev) =>
        prev.map((d) => (d.departmentId === data.departmentId ? data : d)),
      );

      setActionMessage(
        `Department ${data.isActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(err.message || "Unable to update department status.");
    }
  };

  const handleDelete = async (department) => {
    const confirmed = window.confirm(
      `Delete ${department.departmentName}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `http://localhost:5122/api/Departments/${department.departmentId}`,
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
          data.message || `Unable to delete department (${response.status}).`,
        );
      }

      setDepartments((prev) =>
        prev.filter((d) => d.departmentId !== department.departmentId),
      );

      setActionMessage("Department deleted successfully.");
    } catch (err) {
      setActionError(err.message || "Unable to delete department.");
    }
  };

  const handleAssignHod = async (department) => {
    setActionError("");
    setActionMessage("");

    const selectedValue =
      hodSelections[department.departmentId] ??
      department.hodTeacherId?.toString() ??
      "";

    const hodTeacherId = selectedValue === "" ? null : Number(selectedValue);

    setUpdatingHodId(department.departmentId);

    try {
      const response = await fetch(
        `http://localhost:5122/api/Departments/${department.departmentId}/assign-hod`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify({ hodTeacherId }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || `Unable to assign HOD (${response.status}).`,
        );
      }

      setDepartments((prev) =>
        prev.map((d) => (d.departmentId === data.departmentId ? data : d)),
      );

      setHodSelections((prev) => ({
        ...prev,
        [department.departmentId]: data.hodTeacherId?.toString() ?? "",
      }));

      setActionMessage(
        hodTeacherId === null
          ? "HOD assignment removed successfully."
          : "HOD assigned successfully.",
      );
    } catch (err) {
      setActionError(err.message || "Unable to assign HOD.");
    } finally {
      setUpdatingHodId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Department Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage departments, department status, and HOD assignments.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          + Add Department
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Departments</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {departments.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Departments</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Inactive Departments</p>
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
              {editingDepartment ? "Edit Department" : "Create Department"}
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
                Department Name *
              </label>
              <input
                name="departmentName"
                value={form.departmentName}
                onChange={handleFormChange}
                required
                maxLength={150}
                placeholder="e.g. Computer Science and Engineering"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Department Code *
              </label>
              <input
                name="departmentCode"
                value={form.departmentCode}
                onChange={handleFormChange}
                required
                maxLength={20}
                placeholder="e.g. CSE"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleFormChange}
              maxLength={500}
              rows={3}
              placeholder="Enter department description"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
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
            Department is active
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingDepartment
                  ? "Save Changes"
                  : "Create Department"}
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
          placeholder="Search by department name, code, or HOD..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
        />
      </div>

      {/* Department table */}
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-slate-500">
            Loading departments...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-red-600">{error}</p>
        ) : filteredDepartments.length === 0 ? (
          <p className="p-6 text-center text-slate-500">
            No departments found.
          </p>
        ) : (
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-4">Department</th>
                <th className="p-4">Code</th>
                <th className="p-4">HOD Assignment</th>
                <th className="p-4">Teachers</th>
                <th className="p-4">Courses</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filteredDepartments.map((department) => {
                const eligibleTeachers = faculty.filter(
                  (teacher) =>
                    teacher.isActive &&
                    Number(teacher.departmentId) ===
                      Number(department.departmentId),
                );

                return (
                  <tr
                    key={department.departmentId}
                    className="hover:bg-slate-50"
                  >
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">
                        {department.departmentName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {department.description || "No description"}
                      </p>
                    </td>

                    <td className="p-4 font-medium text-slate-700">
                      {department.departmentCode}
                    </td>

                    <td className="p-4">
                      <p className="mb-2 text-slate-700">
                        {department.hodTeacherName || "Not assigned"}
                      </p>

                      <select
                        value={
                          hodSelections[department.departmentId] ??
                          department.hodTeacherId?.toString() ??
                          ""
                        }
                        onChange={(e) =>
                          setHodSelections((prev) => ({
                            ...prev,
                            [department.departmentId]: e.target.value,
                          }))
                        }
                        disabled={!department.isActive}
                        className="mb-2 w-52 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                      >
                        <option value="">No HOD</option>
                        {eligibleTeachers.map((teacher) => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.fullName}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleAssignHod(department)}
                        disabled={
                          updatingHodId === department.departmentId ||
                          !department.isActive
                        }
                        className="block rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {updatingHodId === department.departmentId
                          ? "Saving..."
                          : "Save HOD"}
                      </button>
                    </td>

                    <td className="p-4 text-slate-700">
                      {department.teacherCount}
                    </td>

                    <td className="p-4 text-slate-700">
                      {department.courseCount}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          department.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {department.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="space-y-2 p-4">
                      <button
                        onClick={() => openEditForm(department)}
                        className="block text-sm font-medium text-blue-700 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleToggleStatus(department)}
                        className="block text-sm font-medium text-amber-700 hover:underline"
                      >
                        {department.isActive ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        onClick={() => handleDelete(department)}
                        className="block text-sm font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ManageDepartments;

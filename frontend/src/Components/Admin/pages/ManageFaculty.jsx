
import { useState } from "react";

const API = "http://localhost:5122/api/Teachers";

function ManageFaculty({
  user,
  faculty = [],
  setFaculty,
  departments = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const emptyForm = {
    employeeId: "",
    fullName: "",
    designation: "",
    departmentId: "",
    phone: "",
    personalEmail: "",
    dateOfBirth: "",
    gender: "",
    permanentAddress: "",
    qualification: "",
    specialization: "",
    joiningDate: "",
    isActive: true,
  };

  const [formData, setFormData] = useState(emptyForm);

  const q = query.trim().toLowerCase();

  const visible = faculty.filter(
    (f) =>
      !q ||
      (f.fullName || "").toLowerCase().includes(q) ||
      (f.employeeId || "").toLowerCase().includes(q) ||
      (f.department || "").toLowerCase().includes(q)
  );

  const getDepartmentName = (departmentId) => {
    const department = departments.find(
      (d) =>
        Number(d.departmentId ?? d.id) === Number(departmentId)
    );

    return department?.departmentName ?? department?.name ?? "";
  };

  const mapTeacher = (teacher) => ({
    id: teacher.id,
    employeeId: teacher.employeeId ?? "",
    fullName: teacher.fullName ?? "",
    designation: teacher.designation ?? "",
    departmentId: teacher.departmentId,
    department:
      teacher.departmentName ||
      getDepartmentName(teacher.departmentId),
    departmentName:
      teacher.departmentName ||
      getDepartmentName(teacher.departmentId),
    phone: teacher.phone ?? "",
    personalEmail: teacher.personalEmail ?? "",
    email: teacher.email ?? "",
    cemail: teacher.email ?? "",

    dateOfBirth: teacher.dateOfBirth
      ? teacher.dateOfBirth.split("T")[0]
      : "",
    gender: teacher.gender ?? "",
    permanentAddress: teacher.permanentAddress ?? "",
    qualification: teacher.qualification ?? "",
    specialization: teacher.specialization ?? "",
    joiningDate: teacher.joiningDate
      ? teacher.joiningDate.split("T")[0]
      : "",
    profilePhotoPath: teacher.profilePhotoPath ?? "",

    isActive: teacher.isActive,
  });

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingTeacher(null);
    setShowForm(false);
  };

  const openCreateForm = () => {
    setActionError("");
    setActionSuccess("");
    setSelectedTeacher(null);
    setEditingTeacher(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (teacher) => {
    setActionError("");
    setActionSuccess("");
    setSelectedTeacher(null);
    setEditingTeacher(teacher);

    setFormData({
      employeeId: teacher.employeeId ?? "",
      fullName: teacher.fullName ?? "",
      designation: teacher.designation ?? "",
      departmentId:
        teacher.departmentId != null
          ? String(teacher.departmentId)
          : "",
      phone: teacher.phone ?? "",
      personalEmail: teacher.personalEmail ?? "",
      dateOfBirth: teacher.dateOfBirth ?? "",
      gender: teacher.gender ?? "",
      permanentAddress: teacher.permanentAddress ?? "",
      qualification: teacher.qualification ?? "",
      specialization: teacher.specialization ?? "",
      joiningDate: teacher.joiningDate ?? "",
      isActive: teacher.isActive,
    });

    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setActionError("");
    setActionSuccess("");

    const payload = {
      employeeId: formData.employeeId.trim(),
      fullName: formData.fullName.trim(),
      designation: formData.designation.trim() || null,
      departmentId: Number(formData.departmentId),
      phone: formData.phone.trim() || null,
      personalEmail: formData.personalEmail.trim(),

      dateOfBirth: formData.dateOfBirth || null,
      gender: formData.gender || null,
      permanentAddress: formData.permanentAddress.trim() || null,
      qualification: formData.qualification.trim() || null,
      specialization: formData.specialization.trim() || null,
      joiningDate: formData.joiningDate || null,

      isActive: formData.isActive,
    };

    try {
      const isEditing = Boolean(editingTeacher);

      const response = await fetch(
        isEditing ? `${API}/${editingTeacher.id}` : API,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.title ||
          `Unable to ${isEditing ? "update" : "create"} faculty.`
        );
      }

      const savedTeacher = mapTeacher(data);

      if (isEditing) {
        setFaculty((prev) =>
          prev.map((teacher) =>
            teacher.id === savedTeacher.id
              ? savedTeacher
              : teacher
          )
        );

        setActionSuccess("Faculty updated successfully.");
      } else {
        setFaculty((prev) => [...prev, savedTeacher]);

        setActionSuccess(
          "Faculty created successfully. Initial login credentials have been queued for email delivery."
        );
      }

      resetForm();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (teacher) => {
    const newStatus = !teacher.isActive;

    setUpdatingId(teacher.id);
    setActionError("");
    setActionSuccess("");

    try {
      const response = await fetch(
        `${API}/${teacher.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({
            isActive: newStatus,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message ||
          `Failed to update status (${response.status}).`
        );
      }

      setFaculty((prev) =>
        prev.map((f) =>
          f.id === teacher.id
            ? { ...f, isActive: data.isActive }
            : f
        )
      );

      setActionSuccess(data.message || "Faculty status updated.");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (teacher) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.fullName}?`
    );

    if (!confirmed) return;

    setActionError("");
    setActionSuccess("");

    try {
      const response = await fetch(`${API}/${teacher.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${user?.token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete faculty."
        );
      }

      setFaculty((prev) =>
        prev.filter((f) => f.id !== teacher.id)
      );

      setSelectedTeacher(null);
      setActionSuccess(data.message || "Faculty deleted successfully.");
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <div className="bg-white rounded-lg p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h2 className="text-xl font-bold text-blue-950">
          Manage Faculty
        </h2>

        <button
          onClick={openCreateForm}
          className="bg-red-800 hover:bg-red-900 text-white px-4 py-2 rounded-lg text-sm font-semibold"
        >
          + Add Faculty
        </button>
      </div>

      {actionError && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="mb-4 rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700">
          {actionSuccess}
        </div>
      )}

      {loading && (
        <div className="py-6 text-center text-blue-900">
          Loading faculty...
        </div>
      )}

      {!loading && error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="flex flex-wrap gap-3 mb-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, employee ID or department"
              className="border border-gray-300 rounded-lg p-2 text-sm w-80"
            />

            <span className="text-sm text-gray-500 self-center">
              {visible.length} of {faculty.length} faculty
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-red-800 text-white">
                <tr>
                  <th className="p-2">Employee ID</th>
                  <th className="p-2">Name</th>
                  <th className="p-2">Designation</th>
                  <th className="p-2">Department</th>
                  <th className="p-2">Email</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>

              <tbody>
                {visible.map((f) => (
                  <tr
                    key={f.id}
                    className="border-b border-gray-200 odd:bg-blue-50"
                  >
                    <td className="p-2">{f.employeeId}</td>
                    <td className="p-2">{f.fullName}</td>
                    <td className="p-2">{f.designation || "—"}</td>
                    <td className="p-2">{f.department || "—"}</td>
                    <td className="p-2">{f.cemail || "—"}</td>

                    <td className="p-2">
                      <span
                        className={
                          f.isActive
                            ? "text-green-700 font-bold"
                            : "text-gray-500 font-bold"
                        }
                      >
                        {f.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="p-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            setActionError("");
                            setSelectedTeacher(f);
                            setShowForm(false);
                          }}
                          className="text-blue-600 hover:underline text-xs font-bold"
                        >
                          View
                        </button>

                        <button
                          onClick={() => openEditForm(f)}
                          className="text-green-700 hover:underline text-xs font-bold"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => toggleActive(f)}
                          disabled={updatingId === f.id}
                          className="text-blue-900 hover:underline text-xs font-bold disabled:opacity-50"
                        >
                          {updatingId === f.id
                            ? "Updating..."
                            : f.isActive
                              ? "Deactivate"
                              : "Activate"}
                        </button>

                        <button
                          onClick={() => handleDelete(f)}
                          className="text-red-600 hover:underline text-xs font-bold"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {visible.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-4 text-center text-gray-500"
                    >
                      No faculty found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedTeacher && (
        <div className="mt-6 border rounded-lg p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg text-blue-950">
              Faculty Details
            </h3>

            <button
              onClick={() => setSelectedTeacher(null)}
              className="text-gray-500 hover:text-red-600"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <p><strong>Employee ID:</strong> {selectedTeacher.employeeId || "—"}</p>
            <p><strong>Name:</strong> {selectedTeacher.fullName || "—"}</p>
            <p><strong>Designation:</strong> {selectedTeacher.designation || "—"}</p>
            <p><strong>Department:</strong> {selectedTeacher.department || "—"}</p>
            <p><strong>College Email:</strong> {selectedTeacher.cemail || "—"}</p>
            <p><strong>Personal Email:</strong> {selectedTeacher.personalEmail || "—"}</p>
            <p><strong>Phone:</strong> {selectedTeacher.phone || "—"}</p>
            <p><strong>Date of Birth:</strong> {selectedTeacher.dateOfBirth || "—"}</p>
            <p><strong>Gender:</strong> {selectedTeacher.gender || "—"}</p>
            <p><strong>Permanent Address:</strong> {selectedTeacher.permanentAddress || "—"}</p>
            <p><strong>Qualification:</strong> {selectedTeacher.qualification || "—"}</p>
            <p><strong>Specialization:</strong> {selectedTeacher.specialization || "—"}</p>
            <p><strong>Date of Joining:</strong> {selectedTeacher.joiningDate || "—"}</p>
            <p><strong>Status:</strong> {selectedTeacher.isActive ? "Active" : "Inactive"}</p>
          </div>
        </div>
      )}

      {showForm && (
        <div className="mt-6 border rounded-lg p-5">
          <h3 className="font-bold text-lg text-blue-950 mb-4">
            {editingTeacher ? "Edit Faculty" : "Create Faculty"}
          </h3>

          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                placeholder="Employee ID"
                maxLength={20}
                required
                className="border rounded-lg px-3 py-2"
              />

              <input
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Full Name"
                maxLength={150}
                required
                className="border rounded-lg px-3 py-2"
              />

              <input
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                placeholder="Designation (optional)"
                maxLength={100}
                className="border rounded-lg px-3 py-2"
              />

              <select
                name="departmentId"
                value={formData.departmentId}
                onChange={handleChange}
                required
                className="border rounded-lg px-3 py-2"
              >
                <option value="">Select Department</option>

                {departments.map((department) => (
                  <option
                    key={department.departmentId ?? department.id}
                    value={department.departmentId ?? department.id}
                  >
                    {department.departmentName ?? department.name}
                  </option>
                ))}
              </select>

              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Phone (optional)"
                maxLength={20}
                className="border rounded-lg px-3 py-2"
              />

              <input
                name="personalEmail"
                type="email"
                value={formData.personalEmail}
                onChange={handleChange}
                placeholder="Personal Email"
                maxLength={150}
                required
                className="border rounded-lg px-3 py-2"
              />

              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  className="border rounded-lg px-3 py-2 w-full"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="border rounded-lg px-3 py-2 w-full"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <input
                name="qualification"
                value={formData.qualification}
                onChange={handleChange}
                placeholder="Qualification"
                maxLength={150}
                className="border rounded-lg px-3 py-2"
              />

              <input
                name="specialization"
                value={formData.specialization}
                onChange={handleChange}
                placeholder="Specialization"
                maxLength={200}
                className="border rounded-lg px-3 py-2"
              />

              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Date of Joining
                </label>
                <input
                  type="date"
                  name="joiningDate"
                  value={formData.joiningDate}
                  onChange={handleChange}
                  className="border rounded-lg px-3 py-2 w-full"
                />
              </div>

              <textarea
                name="permanentAddress"
                value={formData.permanentAddress}
                onChange={handleChange}
                placeholder="Permanent Address"
                maxLength={500}
                rows={3}
                className="border rounded-lg px-3 py-2 md:col-span-2"
              />
            </div>

            <label className="flex items-center gap-2 mt-4 text-sm">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
              />
              Active faculty account
            </label>

            <p className="text-xs text-gray-500 mt-3">
              College email is generated automatically using the Employee ID.
              For new faculty, initial login credentials are queued for email delivery.
              Profile photo upload is not available yet.
            </p>

            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="submit"
                disabled={saving}
                className="bg-red-800 text-white px-5 py-2 rounded-lg disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingTeacher
                    ? "Save Changes"
                    : "Create Faculty"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="border px-5 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ManageFaculty;

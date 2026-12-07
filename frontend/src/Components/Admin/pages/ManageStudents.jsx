import { useState } from "react";

const STUDENT_STATUSES = ["Active", "Graduated", "Transferred", "Withdrawn"];

function ManageStudents({
  user,
  students = [],
  setStudents,
  sections = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);

  const [formData, setFormData] = useState({
    sapId: "",
    rollNumber: "",
    fullName: "",
    personalEmail: "",
    sectionId: "",
  });

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const API = "http://localhost:5122/api/Students";

  const getAuthHeaders = (includeContentType = false) => {
    if (!user?.token) {
      throw new Error("Admin authentication token is missing.");
    }

    return {
      ...(includeContentType ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${user.token}`,
    };
  };

  const getErrorMessage = async (response, fallback) => {
    try {
      const data = await response.json();

      if (data?.message) return data.message;

      if (data?.errors) {
        return Object.values(data.errors).flat().join(" ");
      }

      if (data?.title) return data.title;

      return fallback;
    } catch {
      return fallback;
    }
  };

  const getSectionCode = (sectionId) => {
    const section = sections.find((s) => Number(s.id) === Number(sectionId));

    return section?.code || "";
  };

const visible = students.filter((s) => {
  const q = query.trim().toLowerCase();

  return (
    (sectionFilter === "All" || s.section === sectionFilter) &&
    (!q ||
      s.fullName?.toLowerCase().includes(q) ||
      s.rollNumber?.toLowerCase().includes(q) ||
      s.sapId?.toLowerCase().includes(q) ||
      s.cemail?.toLowerCase().includes(q) ||
      s.personalEmail?.toLowerCase().includes(q))
  );
});

  const openEdit = (student) => {
    setActionError("");
    setActionSuccess("");
    setSelectedStudent(null);
    setEditingStudent(student);

    setFormData({
      sapId: student.sapId || "",
      rollNumber: student.rollNumber || "",
      fullName: student.fullName || "",
      personalEmail: student.personalEmail || "",
      sectionId: String(student.sectionId || ""),
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    setActionError("");
    setActionSuccess("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    if (!editingStudent?.id) {
      setActionError("No student selected for editing.");
      return;
    }

    if (
      !formData.sapId.trim() ||
      !formData.rollNumber.trim() ||
      !formData.fullName.trim() ||
      !formData.personalEmail.trim() ||
      !formData.sectionId
    ) {
      setActionError("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.personalEmail.trim())) {
      setActionError("Please enter a valid personal email address.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        sapId: formData.sapId.trim(),
        rollNumber: formData.rollNumber.trim(),
        fullName: formData.fullName.trim(),
        personalEmail: formData.personalEmail.trim(),
        sectionId: Number(formData.sectionId),
      };

      const response = await fetch(`${API}/${editingStudent.id}`, {
        method: "PUT",
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to update student."),
        );
      }

      const data = await response.json().catch(() => null);

      const updatedStudent = {
        ...editingStudent,
        ...data,
        id: editingStudent.id,
        sapId: payload.sapId,
        rollNumber: payload.rollNumber,
        fullName: payload.fullName,
        personalEmail: payload.personalEmail,
        cemail: `${payload.sapId}@dit.edu.in`,
        sectionId: payload.sectionId,
        section: getSectionCode(payload.sectionId),
      };

      setStudents((prev) =>
        prev.map((student) =>
          Number(student.id) === Number(editingStudent.id)
            ? updatedStudent
            : student,
        ),
      );

      setEditingStudent(null);
      setActionSuccess("Student updated successfully.");
    } catch (err) {
      console.error("Student update error:", err);
      setActionError(err.message || "Unable to update student.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (student, newStatus) => {
    if (!STUDENT_STATUSES.includes(newStatus)) {
      setActionError("Invalid student status.");
      return;
    }

    if ((student.status || "Active") === newStatus) {
      return;
    }

    setActionError("");
    setActionSuccess("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    setStatusUpdatingId(student.id);

    try {
      const response = await fetch(`${API}/${student.id}/status`, {
        method: "PATCH",
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to update student status."),
        );
      }

      const data = await response.json();

      const updatedStudent = {
        ...student,
        status: data.status ?? newStatus,
      };

      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === Number(student.id) ? updatedStudent : s,
        ),
      );

      setSelectedStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? updatedStudent : prev,
      );

      setEditingStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? updatedStudent : prev,
      );

      setActionSuccess(
        `Student status changed to ${newStatus}. ${
          newStatus === "Active"
            ? "Login access is enabled."
            : "Login access is disabled."
        }`,
      );
    } catch (err) {
      console.error("Student status update error:", err);
      setActionError(err.message || "Unable to update student status.");
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${student.fullName} and their linked login account? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    setActionSuccess("");

    if (!user?.token) {
      setActionError("Admin authentication token is missing.");
      return;
    }

    setDeletingId(student.id);

    try {
      const response = await fetch(`${API}/${student.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to delete student."),
        );
      }

      setStudents((prev) =>
        prev.filter((s) => Number(s.id) !== Number(student.id)),
      );

      setSelectedStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? null : prev,
      );

      setEditingStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? null : prev,
      );

      setActionSuccess(
        "Student and linked login account deleted successfully.",
      );
    } catch (err) {
      console.error("Student deletion error:", err);
      setActionError(err.message || "Unable to delete student.");
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-700";

      case "Graduated":
        return "bg-blue-100 text-blue-700";

      case "Transferred":
        return "bg-yellow-100 text-yellow-700";

      case "Withdrawn":
        return "bg-red-100 text-red-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="bg-white rounded-lg p-6">
      <h2 className="text-xl font-bold text-blue-950 mb-4">Manage Students</h2>

      {actionError && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="bg-green-100 text-green-700 p-3 rounded mb-4">
          {actionSuccess}
        </div>
      )}

      {loading && <p className="text-gray-500">Loading students...</p>}

      {!loading && error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          <div className="flex flex-col md:flex-row gap-3 mb-5">
            <input
              type="text"
              placeholder="Search by name, SAP ID, roll number, college email or personal email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border rounded-lg px-4 py-2 flex-1"
            />

            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="border rounded-lg px-4 py-2"
            >
              <option value="All">All Sections</option>

              {sections.map((section) => (
                <option key={section.id} value={section.code}>
                  {section.code}
                </option>
              ))}
            </select>
          </div>

          <p className="text-sm text-gray-500 mb-3">
            Showing {visible.length} students
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-blue-950 text-white">
                <tr>
                  <th className="p-3">SAP ID</th>
                  <th className="p-3">Roll Number</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Section</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {visible.map((student) => {
                  const currentStatus = student.status || "Active";

                  return (
                    <tr key={student.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{student.sapId}</td>
                      <td className="p-3">{student.rollNumber}</td>
                      <td className="p-3">{student.fullName}</td>
                      <td className="p-3">{student.cemail}</td>
                      <td className="p-3">{student.section}</td>

                      <td className="p-3">
                        <div className="flex flex-col gap-2">
                          <span
                            className={`inline-block w-fit px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass(
                              currentStatus,
                            )}`}
                          >
                            {currentStatus}
                          </span>

                          <select
                            value={currentStatus}
                            onChange={(e) =>
                              handleStatusChange(student, e.target.value)
                            }
                            disabled={
                              statusUpdatingId === student.id ||
                              deletingId === student.id
                            }
                            className="border rounded px-2 py-1 text-xs disabled:opacity-50"
                          >
                            {STUDENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>

                          {statusUpdatingId === student.id && (
                            <span className="text-xs text-gray-500">
                              Updating...
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="flex gap-2 flex-wrap">
                          <button
                            onClick={() => {
                              setActionError("");
                              setActionSuccess("");
                              setEditingStudent(null);
                              setSelectedStudent(student);
                            }}
                            className="text-blue-600 hover:underline"
                          >
                            View
                          </button>

                          <button
                            onClick={() => openEdit(student)}
                            disabled={
                              currentStatus !== "Active" ||
                              statusUpdatingId === student.id ||
                              deletingId === student.id
                            }
                            className="text-green-600 hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(student)}
                            disabled={
                              deletingId === student.id ||
                              statusUpdatingId === student.id
                            }
                            className="text-red-600 hover:underline disabled:opacity-50"
                          >
                            {deletingId === student.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {visible.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center p-6 text-gray-500">
                      No students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Student Details */}
      {selectedStudent && (
        <div className="mt-6 border rounded-lg p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg text-blue-950">Student Details</h3>

            <button
              onClick={() => setSelectedStudent(null)}
              className="text-gray-500 hover:text-red-600"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <p>
              <strong>SAP ID:</strong> {selectedStudent.sapId}
            </p>

            <p>
              <strong>Roll Number:</strong> {selectedStudent.rollNumber}
            </p>

            <p>
              <strong>Full Name:</strong> {selectedStudent.fullName}
            </p>

            <p>
              <strong>College Email:</strong> {selectedStudent.cemail}
            </p>

            <p>
              <strong>Personal Email:</strong>{" "}
              {selectedStudent.personalEmail || "Not available"}
            </p>

            <p>
              <strong>Section:</strong> {selectedStudent.section}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass(
                  selectedStudent.status || "Active",
                )}`}
              >
                {selectedStudent.status || "Active"}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Edit Student */}
      {editingStudent && (
        <div className="mt-6 border rounded-lg p-5">
          <h3 className="font-bold text-lg text-blue-950 mb-4">Edit Student</h3>

          <form onSubmit={handleUpdate}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                name="sapId"
                value={formData.sapId}
                onChange={handleChange}
                placeholder="SAP ID"
                maxLength={30}
                required
                className="border rounded-lg px-3 py-2"
              />

              <input
                name="rollNumber"
                value={formData.rollNumber}
                onChange={handleChange}
                placeholder="Roll Number"
                maxLength={30}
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
                name="personalEmail"
                type="email"
                value={formData.personalEmail}
                onChange={handleChange}
                placeholder="Personal Email"
                maxLength={150}
                required
                className="border rounded-lg px-3 py-2"
              />

              <select
                name="sectionId"
                value={formData.sectionId}
                onChange={handleChange}
                required
                className="border rounded-lg px-3 py-2"
              >
                <option value="">Select Section</option>

                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-950 text-white px-5 py-2 rounded-lg disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                disabled={saving}
                className="border px-5 py-2 rounded-lg disabled:opacity-50"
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

export default ManageStudents;


import { useState } from "react";

const STUDENT_STATUSES = ["Active", "Graduated", "Transferred", "Withdrawn"];

const EMPTY_FORM = {
  sapId: "",
  admissionNumber: "",
  rollNumber: "",
  fullName: "",
  fatherName: "",
  dateOfBirth: "",
  gender: "",
  personalEmail: "",
  mobileNumber: "",
  permanentAddress: "",
  admissionDate: "",
  admissionBatchId: "",
  sectionId: "",
  previousQualification: "",
  previousInstitution: "",
  previousBoardUniversity: "",
  previousEducationScore: "",
  previousEducationScoreType: "",
};

function dateValue(value) {
  return value ? String(value).slice(0, 10) : "";
}

function ManageStudents({
  user,
  students = [],
  setStudents,
  sections = [],
  programs = [],
  specializations = [],
  admissionBatches = [],
  admissionBatchLoading = false,
  admissionBatchError = "",
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [semesterUpdatingId, setSemesterUpdatingId] = useState(null);
  const [specializationUpdatingId, setSpecializationUpdatingId] = useState(null);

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
    const section = sections.find(
      (s) => Number(s.id) === Number(sectionId),
    );

    return section?.code || "";
  };

  const getAdmissionBatchName = (batchId) => {
    const batch = admissionBatches.find(
      (b) => Number(b.id) === Number(batchId),
    );

    return batch?.name || "";
  };

  const selectedBatch = admissionBatches.find(
    (batch) => Number(batch.id) === Number(formData.admissionBatchId),
  );

  const selectedProgram = programs.find(
    (program) => Number(program.id) === Number(selectedBatch?.programId),
  );

  const availableSections = selectedProgram
    ? sections.filter(
        (section) =>
          Number(section.departmentId) ===
          Number(selectedProgram.departmentId),
      )
    : sections;

  const visible = students.filter((student) => {
    const q = query.trim().toLowerCase();

    return (
      (sectionFilter === "All" || student.section === sectionFilter) &&
      (!q ||
        student.fullName?.toLowerCase().includes(q) ||
        student.rollNumber?.toLowerCase().includes(q) ||
        student.sapId?.toLowerCase().includes(q) ||
        student.admissionNumber?.toLowerCase().includes(q) ||
        student.cemail?.toLowerCase().includes(q) ||
        student.personalEmail?.toLowerCase().includes(q))
    );
  });

  const openEdit = (student) => {
    setActionError("");
    setActionSuccess("");
    setSelectedStudent(null);
    setEditingStudent(student);

    setFormData({
      sapId: student.sapId || "",
      admissionNumber: student.admissionNumber || "",
      rollNumber: student.rollNumber || "",
      fullName: student.fullName || "",
      fatherName: student.fatherName || "",
      dateOfBirth: dateValue(student.dateOfBirth),
      gender: student.gender || "",
      personalEmail: student.personalEmail || "",
      mobileNumber: student.mobileNumber || "",
      permanentAddress: student.permanentAddress || "",
      admissionDate: dateValue(student.admissionDate),
      admissionBatchId: student.admissionBatchId
        ? String(student.admissionBatchId)
        : "",
      sectionId: student.sectionId ? String(student.sectionId) : "",
      previousQualification: student.previousQualification || "",
      previousInstitution: student.previousInstitution || "",
      previousBoardUniversity: student.previousBoardUniversity || "",
      previousEducationScore:
        student.previousEducationScore ?? "",
      previousEducationScoreType:
        student.previousEducationScoreType || "",
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "admissionBatchId" ? { sectionId: "" } : {}),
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

    const requiredFields = [
      "sapId",
      "admissionNumber",
      "rollNumber",
      "fullName",
      "dateOfBirth",
      "gender",
      "personalEmail",
      "mobileNumber",
      "permanentAddress",
      "admissionDate",
      "admissionBatchId",
      "sectionId",
    ];

    if (requiredFields.some((field) => !String(formData[field] ?? "").trim())) {
      setActionError("Please complete all required student fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.personalEmail.trim())) {
      setActionError("Please enter a valid personal email address.");
      return;
    }

    const score =
      formData.previousEducationScore === ""
        ? null
        : Number(formData.previousEducationScore);

    if (
      score !== null &&
      (!Number.isFinite(score) || score < 0 || score > 100)
    ) {
      setActionError("Previous education score must be between 0 and 100.");
      return;
    }

    if (score !== null && !formData.previousEducationScoreType.trim()) {
      setActionError("Please specify whether the previous score is Percentage or CGPA.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        sapId: formData.sapId.trim(),
        admissionNumber: formData.admissionNumber.trim(),
        rollNumber: formData.rollNumber.trim(),
        fullName: formData.fullName.trim(),
fatherName: formData.fatherName.trim() || null,
dateOfBirth: formData.dateOfBirth,
        gender: formData.gender.trim(),
        personalEmail: formData.personalEmail.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        permanentAddress: formData.permanentAddress.trim(),
        admissionDate: formData.admissionDate,
        admissionBatchId: Number(formData.admissionBatchId),
        sectionId: Number(formData.sectionId),
        previousQualification: formData.previousQualification.trim() || null,
        previousInstitution: formData.previousInstitution.trim() || null,
        previousBoardUniversity:
          formData.previousBoardUniversity.trim() || null,
        previousEducationScore: score,
        previousEducationScoreType:
          formData.previousEducationScoreType.trim() || null,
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

      const updatedStudent = {
        ...editingStudent,
        ...payload,
        id: editingStudent.id,
        cemail: `${payload.sapId}@dit.edu.in`,
        email: `${payload.sapId}@dit.edu.in`,
        section: getSectionCode(payload.sectionId),
        admissionBatchName: getAdmissionBatchName(payload.admissionBatchId),
      };

      setStudents((prev) =>
        prev.map((student) =>
          Number(student.id) === Number(editingStudent.id)
            ? updatedStudent
            : student,
        ),
      );

      setEditingStudent(null);
      setFormData(EMPTY_FORM);
      setActionSuccess("Student updated successfully.");
    } catch (err) {
      console.error("Student update error:", err);
      setActionError(err.message || "Unable to update student.");
    } finally {
      setSaving(false);
    }
  };

  const handleSemesterChange = async (student, currentSemester) => {
    const semester = Number(currentSemester);

    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      setActionError("Current semester must be between 1 and 8.");
      return;
    }

    setActionError("");
    setActionSuccess("");

    try {
      setSemesterUpdatingId(student.id);

      const response = await fetch(`${API}/${student.id}/semester`, {
        method: "PATCH",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ currentSemester: semester }),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to update current semester."),
        );
      }

      const updatedStudent = {
        ...student,
        currentSemester: semester,
      };

      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === Number(student.id) ? updatedStudent : s,
        ),
      );

      setSelectedStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? updatedStudent : prev,
      );

      setActionSuccess(`Current semester updated to Semester ${semester}.`);
    } catch (err) {
      console.error("Student semester update error:", err);
      setActionError(err.message || "Unable to update current semester.");
    } finally {
      setSemesterUpdatingId(null);
    }
  };

  const handleSpecializationChange = async (student, specializationId) => {
    const selectedId = Number(specializationId);

    if (!selectedId) {
      setActionError("Please select a specialization.");
      return;
    }

    const batch = admissionBatches.find(
      (item) => Number(item.id) === Number(student.admissionBatchId),
    );

    const specialization = specializations.find(
      (item) => Number(item.id) === selectedId && item.isActive,
    );

    if (!batch || !specialization ||
        Number(specialization.programId) !== Number(batch.programId)) {
      setActionError("Select an active specialization belonging to the student's program.");
      return;
    }

    setActionError("");
    setActionSuccess("");

    try {
      setSpecializationUpdatingId(student.id);

      const response = await fetch(`${API}/${student.id}/specialization`, {
        method: "PATCH",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ specializationId: selectedId }),
      });

      if (!response.ok) {
        throw new Error(
          await getErrorMessage(response, "Unable to assign specialization."),
        );
      }

      const data = await response.json();

      const updatedStudent = {
        ...student,
        specializationId: data.specializationId ?? selectedId,
        specializationCode: data.specializationCode ?? specialization.code,
        specializationName: data.specializationName ?? specialization.name,
      };

      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === Number(student.id) ? updatedStudent : s,
        ),
      );

      setSelectedStudent((prev) =>
        Number(prev?.id) === Number(student.id) ? updatedStudent : prev,
      );

      setActionSuccess(
        `Specialization "${updatedStudent.specializationName}" assigned successfully.`,
      );
    } catch (err) {
      console.error("Student specialization assignment error:", err);
      setActionError(err.message || "Unable to assign specialization.");
    } finally {
      setSpecializationUpdatingId(null);
    }
  };

  const handleStatusChange = async (student, newStatus) => {
    if (!STUDENT_STATUSES.includes(newStatus)) {
      setActionError("Invalid student status.");
      return;
    }

    if ((student.status || "Active") === newStatus) return;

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
        body: JSON.stringify({ status: newStatus }),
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

  const fieldClass = "border rounded-lg px-3 py-2 w-full";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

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
              placeholder="Search by name, SAP ID, admission number, roll number or email..."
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
                  <th className="p-3">College Email</th>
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
                      <td className="p-3">{student.cemail || student.email}</td>
                      <td className="p-3">{student.section}</td>

                      <td className="p-3">
                        <div className="flex flex-col gap-2">
                          <span
                            className={`inline-block w-fit px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass(currentStatus)}`}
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
                            {deletingId === student.id ? "Deleting..." : "Delete"}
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
            <p><strong>SAP ID:</strong> {selectedStudent.sapId || "—"}</p>
            <p><strong>Admission Number:</strong> {selectedStudent.admissionNumber || "—"}</p>
            <p><strong>Roll Number:</strong> {selectedStudent.rollNumber || "—"}</p>
            <p><strong>Full Name:</strong> {selectedStudent.fullName || "—"}</p>
            <p><strong>Father's Name:</strong> {selectedStudent.fatherName || "—"}</p>
            <p><strong>Date of Birth:</strong> {dateValue(selectedStudent.dateOfBirth) || "—"}</p>
            <p><strong>Gender:</strong> {selectedStudent.gender || "—"}</p>
            <p><strong>College Email:</strong> {selectedStudent.cemail || selectedStudent.email || "—"}</p>
            <p><strong>Personal Email:</strong> {selectedStudent.personalEmail || "—"}</p>
            <p><strong>Mobile Number:</strong> {selectedStudent.mobileNumber || "—"}</p>
            <p><strong>Permanent Address:</strong> {selectedStudent.permanentAddress || "—"}</p>
            <p><strong>Admission Date:</strong> {dateValue(selectedStudent.admissionDate) || "—"}</p>
            <p><strong>Admission Batch:</strong> {selectedStudent.admissionBatchName || getAdmissionBatchName(selectedStudent.admissionBatchId) || "—"}</p>
            <p><strong>Section:</strong> {selectedStudent.section || "—"}</p>
            <p><strong>Previous Qualification:</strong> {selectedStudent.previousQualification || "—"}</p>
            <p><strong>Previous Institution:</strong> {selectedStudent.previousInstitution || "—"}</p>
            <p><strong>Previous Board/University:</strong> {selectedStudent.previousBoardUniversity || "—"}</p>
            <p>
              <strong>Previous Education Score:</strong>{" "}
              {selectedStudent.previousEducationScore ?? "—"}{" "}
              {selectedStudent.previousEducationScoreType || ""}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass(selectedStudent.status || "Active")}`}>
                {selectedStudent.status || "Active"}
              </span>
            </p>
          </div>

          <div className="mt-6 border-t pt-5">
            <h4 className="font-semibold text-blue-950 mb-3">
              Academic Progression
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label>
                <span className={labelClass}>Current Semester</span>
                <select
                  value={selectedStudent.currentSemester || 1}
                  onChange={(e) =>
                    handleSemesterChange(selectedStudent, e.target.value)
                  }
                  disabled={
                    selectedStudent.status !== "Active" ||
                    semesterUpdatingId === selectedStudent.id
                  }
                  className={fieldClass}
                >
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    ),
                  )}
                </select>
                {semesterUpdatingId === selectedStudent.id && (
                  <span className="text-xs text-gray-500">
                    Updating semester...
                  </span>
                )}
              </label>

              {(selectedStudent.currentSemester || 1) >= 5 && (
                <label>
                  <span className={labelClass}>Specialization</span>
                  <select
                    value={selectedStudent.specializationId || ""}
                    onChange={(e) =>
                      handleSpecializationChange(selectedStudent, e.target.value)
                    }
                    disabled={
                      selectedStudent.status !== "Active" ||
                      specializationUpdatingId === selectedStudent.id
                    }
                    className={fieldClass}
                  >
                    <option value="">Select Specialization</option>
                    {specializations
                      .filter((specialization) => {
                        const batch = admissionBatches.find(
                          (item) =>
                            Number(item.id) ===
                            Number(selectedStudent.admissionBatchId),
                        );

                        return (
                          specialization.isActive &&
                          batch &&
                          Number(specialization.programId) ===
                            Number(batch.programId)
                        );
                      })
                      .map((specialization) => (
                        <option key={specialization.id} value={specialization.id}>
                          {specialization.code} - {specialization.name}
                        </option>
                      ))}
                  </select>
                  {specializationUpdatingId === selectedStudent.id && (
                    <span className="text-xs text-gray-500">
                      Assigning specialization...
                    </span>
                  )}
                  {selectedStudent.specializationName && (
                    <span className="block text-xs text-gray-500 mt-1">
                      Assigned: {selectedStudent.specializationName}
                    </span>
                  )}
                </label>
              )}
            </div>

            {(selectedStudent.currentSemester || 1) < 5 && (
              <p className="text-xs text-gray-500 mt-2">
                Specialization assignment becomes available from Semester 5.
              </p>
            )}
          </div>
        </div>
      )}

      {editingStudent && (
        <div className="mt-6 border rounded-lg p-5">
          <h3 className="font-bold text-lg text-blue-950 mb-4">Edit Student</h3>

          {admissionBatchError && (
            <p className="text-red-600 text-sm mb-3">{admissionBatchError}</p>
          )}

          {admissionBatchLoading && (
            <p className="text-gray-500 text-sm mb-3">Loading admission batches...</p>
          )}

          <form onSubmit={handleUpdate}>
            <h4 className="font-semibold text-blue-950 mb-3">Personal Details</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label>
                <span className={labelClass}>SAP ID *</span>
                <input name="sapId" value={formData.sapId} onChange={handleChange} maxLength={30} required className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Admission Number *</span>
                <input name="admissionNumber" value={formData.admissionNumber} onChange={handleChange} maxLength={30} required className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Roll Number *</span>
                <input name="rollNumber" value={formData.rollNumber} onChange={handleChange} maxLength={30} required className={fieldClass} />
              </label>

             <label>
  <span className={labelClass}>Full Name *</span>
  <input
    name="fullName"
    value={formData.fullName}
    onChange={handleChange}
    maxLength={150}
    required
    className={fieldClass}
  />
</label>

<label>
  <span className={labelClass}>Father's Name</span>
  <input
    name="fatherName"
    value={formData.fatherName}
    onChange={handleChange}
    maxLength={150}
    className={fieldClass}
  />
</label>

              <label>
                <span className={labelClass}>Date of Birth *</span>
                <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} required className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Gender *</span>
                <select name="gender" value={formData.gender} onChange={handleChange} required className={fieldClass}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>
                <span className={labelClass}>Personal Email *</span>
                <input type="email" name="personalEmail" value={formData.personalEmail} onChange={handleChange} maxLength={150} required className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Mobile Number *</span>
                <input name="mobileNumber" value={formData.mobileNumber} onChange={handleChange} maxLength={20} required className={fieldClass} />
              </label>

              <label className="md:col-span-2">
                <span className={labelClass}>Permanent Address *</span>
                <textarea name="permanentAddress" value={formData.permanentAddress} onChange={handleChange} maxLength={500} required rows={3} className={fieldClass} />
              </label>
            </div>

            <h4 className="font-semibold text-blue-950 mt-6 mb-3">Admission Details</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label>
                <span className={labelClass}>Admission Date *</span>
                <input type="date" name="admissionDate" value={formData.admissionDate} onChange={handleChange} required className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Admission Batch *</span>
                <select
                  name="admissionBatchId"
                  value={formData.admissionBatchId}
                  onChange={handleChange}
                  required
                  disabled={admissionBatchLoading}
                  className={fieldClass}
                >
                  <option value="">Select Admission Batch</option>
                  {admissionBatches.filter((batch) => batch.isActive).map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className={labelClass}>Section *</span>
                <select
                  name="sectionId"
                  value={formData.sectionId}
                  onChange={handleChange}
                  required
                  disabled={!formData.admissionBatchId}
                  className={fieldClass}
                >
                  <option value="">Select Section</option>
                  {availableSections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.code}
                    </option>
                  ))}
                </select>
                {formData.admissionBatchId && availableSections.length === 0 && (
                  <span className="text-xs text-red-600">
                    No active sections are available for this batch's program department.
                  </span>
                )}
              </label>
            </div>

            <h4 className="font-semibold text-blue-950 mt-6 mb-3">Previous Education (Optional)</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label>
                <span className={labelClass}>Previous Qualification</span>
                <input name="previousQualification" value={formData.previousQualification} onChange={handleChange} maxLength={100} className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Previous Institution</span>
                <input name="previousInstitution" value={formData.previousInstitution} onChange={handleChange} maxLength={150} className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Previous Board / University</span>
                <input name="previousBoardUniversity" value={formData.previousBoardUniversity} onChange={handleChange} maxLength={150} className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Previous Education Score (0–100)</span>
                <input type="number" name="previousEducationScore" value={formData.previousEducationScore} onChange={handleChange} min="0" max="100" step="0.01" className={fieldClass} />
              </label>

              <label>
                <span className={labelClass}>Score Type</span>
                <select name="previousEducationScoreType" value={formData.previousEducationScoreType} onChange={handleChange} className={fieldClass}>
                  <option value="">Select Score Type</option>
                  <option value="Percentage">Percentage</option>
                  <option value="CGPA">CGPA</option>
                </select>
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                disabled={saving || admissionBatchLoading}
                className="bg-blue-950 text-white px-5 py-2 rounded-lg disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingStudent(null);
                  setFormData(EMPTY_FORM);
                  setActionError("");
                }}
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

import { useEffect, useState } from "react";

const API = "http://localhost:5122/api";

export default function ManageStudentEnrollments({ user }) {
  const token = user?.token;

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [eligibleStudents, setEligibleStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [savingStudentId, setSavingStudentId] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState(null);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  useEffect(() => {
    const loadAssignments = async () => {
      try {
        if (!token) throw new Error("Admin authentication token is missing.");

        const response = await fetch(`${API}/ClassAssignments`, { headers });

        if (!response.ok) {
          throw new Error("Unable to load class assignments.");
        }

        const data = await response.json();
        setAssignments(data);

        if (data.length > 0) {
          setSelectedAssignmentId(String(data[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setInitialLoading(false);
      }
    };

    loadAssignments();
  }, [token]);

  const loadEnrollmentData = async (assignmentId) => {
    if (!assignmentId) {
      setEligibleStudents([]);
      setEnrollments([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [eligibleResponse, enrollmentResponse] = await Promise.all([
        fetch(
          `${API}/StudentCourseEnrollments/eligible-students/${assignmentId}`,
          { headers }
        ),
        fetch(
          `${API}/StudentCourseEnrollments/assignment/${assignmentId}`,
          { headers }
        ),
      ]);

      if (!eligibleResponse.ok || !enrollmentResponse.ok) {
        throw new Error("Unable to load enrollment information.");
      }

      const [eligibleData, enrollmentData] = await Promise.all([
        eligibleResponse.json(),
        enrollmentResponse.json(),
      ]);

      setEligibleStudents(eligibleData);
      setEnrollments(enrollmentData);
    } catch (err) {
      setError(err.message);
      setEligibleStudents([]);
      setEnrollments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollmentData(selectedAssignmentId);
  }, [selectedAssignmentId, token]);

  const handleEnroll = async (student) => {
    if (!selectedAssignmentId) return;

    setSavingStudentId(student.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/StudentCourseEnrollments`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          studentId: student.id,
          classAssignmentId: Number(selectedAssignmentId),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to enroll student.");
      }

      setSuccess(`${student.fullName} enrolled successfully.`);
      await loadEnrollmentData(selectedAssignmentId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingStudentId(null);
    }
  };

  const handleWithdraw = async (enrollment) => {
    const confirmed = window.confirm(
      `Withdraw ${enrollment.studentName} (${enrollment.rollNumber}) from this course?`
    );

    if (!confirmed) return;

    setWithdrawingId(enrollment.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/StudentCourseEnrollments/${enrollment.id}/withdraw`,
        {
          method: "PATCH",
          headers,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to withdraw enrollment.");
      }

      setSuccess(`${enrollment.studentName} has been withdrawn.`);
      await loadEnrollmentData(selectedAssignmentId);
    } catch (err) {
      setError(err.message);
    } finally {
      setWithdrawingId(null);
    }
  };

  const selectedAssignment = assignments.find(
    (item) => String(item.id) === String(selectedAssignmentId)
  );

  const registeredCount = enrollments.filter(
    (item) => item.status !== "Withdrawn"
  ).length;

  if (initialLoading) {
    return <p className="p-6 text-slate-500">Loading class assignments...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          Student Course Enrollment
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enroll active students into courses assigned to their section.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Select Class Assignment
        </label>

        <select
          value={selectedAssignmentId}
          onChange={(e) => setSelectedAssignmentId(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
        >
          <option value="">Select a class assignment</option>
          {assignments.map((assignment) => (
            <option key={assignment.id} value={assignment.id}>
              {assignment.courseCode} - {assignment.courseName} (
              {assignment.sectionCode}) - {assignment.academicTermName || "No term"}
            </option>
          ))}
        </select>

        {selectedAssignment && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Course</p>
              <p className="font-semibold text-slate-800">
                {selectedAssignment.courseCode}
              </p>
              <p className="text-sm text-slate-600">
                {selectedAssignment.courseName}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Section</p>
              <p className="font-semibold text-slate-800">
                {selectedAssignment.sectionCode}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Registered Students</p>
              <p className="text-xl font-bold text-blue-700">
                {registeredCount}
              </p>
            </div>
          </div>
        )}
      </div>

      {!selectedAssignmentId ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          Create a class assignment before enrolling students.
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          Loading enrollment information...
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Eligible Students
                </h3>
                <p className="text-sm text-slate-500">
                  Active students belonging to {selectedAssignment?.sectionCode}.
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                {eligibleStudents.length} available
              </span>
            </div>

            {eligibleStudents.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No eligible active students found in this section.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Roll Number</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Section</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eligibleStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {student.rollNumber}
                        </td>
                        <td className="px-4 py-3">{student.fullName}</td>
                        <td className="px-4 py-3">{student.sectionCode}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleEnroll(student)}
                            disabled={savingStudentId === student.id}
                            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {savingStudentId === student.id
                              ? "Enrolling..."
                              : "Enroll"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-800">
                Enrollment Records
              </h3>
              <p className="text-sm text-slate-500">
                Current and withdrawn enrollment history for this assignment.
              </p>
            </div>

            {enrollments.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No enrollment records found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Roll Number</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Registration Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollments.map((enrollment) => (
                      <tr key={enrollment.id}>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {enrollment.rollNumber}
                        </td>
                        <td className="px-4 py-3">
                          {enrollment.studentName}
                        </td>
                        <td className="px-4 py-3">
                          {enrollment.registrationDate}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              enrollment.status === "Withdrawn"
                                ? "bg-red-50 text-red-700"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {enrollment.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {enrollment.status !== "Withdrawn" && (
                            <button
                              onClick={() => handleWithdraw(enrollment)}
                              disabled={withdrawingId === enrollment.id}
                              className="font-medium text-red-600 hover:underline disabled:opacity-50"
                            >
                              {withdrawingId === enrollment.id
                                ? "Withdrawing..."
                                : "Withdraw"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

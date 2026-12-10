
import { useCallback, useEffect, useState } from "react";

const API_BASE = "http://localhost:5122/api";

function EnterMarks({ user }) {
  const token = user?.token;

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState("");
  const [assessments, setAssessments] = useState([]);
  const [selectedAssessment, setSelectedAssessment] = useState("");
  const [students, setStudents] = useState([]);

  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [marks, setMarks] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message ||
          data?.title ||
          `Request failed (${response.status})`
      );
    }

    return data;
  }, [token]);

  useEffect(() => {
    if (!token) {
      setError("Please log in again. Authentication token is missing.");
      setLoadingAssignments(false);
      return;
    }

    let cancelled = false;

    async function loadAssignments() {
      try {
        setLoadingAssignments(true);
        setError("");

        const data = await request("/ClassAssignments/my");

        if (!cancelled) {
          setAssignments(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoadingAssignments(false);
      }
    }

    loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [request, token]);

  useEffect(() => {
    if (!selectedAssignment) {
      setAssessments([]);
      setSelectedAssessment("");
      setStudents([]);
      return;
    }

    let cancelled = false;

    async function loadAssessments() {
      try {
        setLoadingAssessments(true);
        setError("");
        setSuccess("");
        setSelectedAssessment("");
        setStudents([]);
        setMarks({});

        const data = await request(
          `/Assessments/assignment/${selectedAssignment}`
        );

        if (!cancelled) {
          setAssessments(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoadingAssessments(false);
      }
    }

    loadAssessments();

    return () => {
      cancelled = true;
    };
  }, [selectedAssignment, request]);

  useEffect(() => {
    if (!selectedAssessment) {
      setStudents([]);
      setMarks({});
      return;
    }

    let cancelled = false;

    async function loadStudents() {
      try {
        setLoadingStudents(true);
        setError("");
        setSuccess("");
        setMarks({});

        const data = await request(
          `/Marks/assessment/${selectedAssessment}/students`
        );

        if (!cancelled) {
          const eligibleStudents = data?.students || [];
          setStudents(eligibleStudents);

          const initialMarks = {};

          eligibleStudents.forEach((student) => {
            initialMarks[student.id] =
              student.obtainedMarks === null ||
              student.obtainedMarks === undefined
                ? ""
                : String(student.obtainedMarks);
          });

          setMarks(initialMarks);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoadingStudents(false);
      }
    }

    loadStudents();

    return () => {
      cancelled = true;
    };
  }, [selectedAssessment, request]);

  const currentAssessment = assessments.find(
    (assessment) =>
      String(assessment.id) === String(selectedAssessment)
  );

  const updateMark = (studentId, value) => {
    setError("");
    setSuccess("");

    if (value !== "") {
      const number = Number(value);

      if (
        !Number.isFinite(number) ||
        number < 0 ||
        number > Number(currentAssessment?.maximumMarks)
      ) {
        return;
      }
    }

    setMarks((previous) => ({
      ...previous,
      [studentId]: value,
    }));
  };

  const saveMarks = async () => {
    if (!currentAssessment) {
      setError("Please select an assessment.");
      return;
    }

    const filledStudents = students.filter(
      (student) => marks[student.id] !== ""
    );

    if (filledStudents.length === 0) {
      setError("Enter at least one student's marks before saving.");
      return;
    }

    for (const student of filledStudents) {
      const value = Number(marks[student.id]);

      if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > Number(currentAssessment.maximumMarks)
      ) {
        setError(
          `Marks for ${student.fullName} must be between 0 and ${currentAssessment.maximumMarks}.`
        );
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const existingMarks = filledStudents.filter(
        (student) => student.markId
      );

      const newMarks = filledStudents.filter(
        (student) => !student.markId
      );

      // Update previously saved marks.
      for (const student of existingMarks) {
        await request(`/Marks/${student.markId}`, {
          method: "PUT",
          body: JSON.stringify({
            obtainedMarks: Number(marks[student.id]),
          }),
        });
      }

      // Submit marks for students who do not have a mark record yet.
      if (newMarks.length > 0) {
        await request(
          `/Marks/assessment/${selectedAssessment}`,
          {
            method: "POST",
            body: JSON.stringify({
              records: newMarks.map((student) => ({
                studentId: student.id,
                obtainedMarks: Number(marks[student.id]),
              })),
            }),
          }
        );
      }

      setSuccess("Marks saved successfully.");

      // Reload the saved records and mark IDs.
      const data = await request(
        `/Marks/assessment/${selectedAssessment}/students`
      );

      const refreshedStudents = data?.students || [];
      setStudents(refreshedStudents);

      const refreshedMarks = {};

      refreshedStudents.forEach((student) => {
        refreshedMarks[student.id] =
          student.obtainedMarks === null ||
          student.obtainedMarks === undefined
            ? ""
            : String(student.obtainedMarks);
      });

      setMarks(refreshedMarks);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Enter Marks
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter and update marks for students enrolled in your assigned classes.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Select Class Assignment
          </label>

          <select
            value={selectedAssignment}
            onChange={(e) => {
              setSelectedAssignment(e.target.value);
              setSuccess("");
              setError("");
            }}
            disabled={loadingAssignments}
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">
              {loadingAssignments
                ? "Loading assignments..."
                : "Select a class assignment"}
            </option>

            {assignments.map((assignment) => (
              <option key={assignment.id} value={assignment.id}>
                {assignment.courseCode} - {assignment.courseName} (
                {assignment.sectionCode})
                {assignment.academicTermName
                  ? ` - ${assignment.academicTermName}`
                  : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Select Assessment
          </label>

          <select
            value={selectedAssessment}
            onChange={(e) => {
              setSelectedAssessment(e.target.value);
              setError("");
              setSuccess("");
            }}
            disabled={!selectedAssignment || loadingAssessments}
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">
              {loadingAssessments
                ? "Loading assessments..."
                : "Select an assessment"}
            </option>

            {assessments.map((assessment) => (
              <option key={assessment.id} value={assessment.id}>
                {assessment.courseAssessmentComponentName
                  ? `${assessment.courseAssessmentComponentName} - `
                  : ""}
                {assessment.name} (Max: {assessment.maximumMarks})
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedAssignment && !loadingAssessments && assessments.length === 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No assessments have been configured for this class assignment yet.
        </div>
      )}

      {currentAssessment && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                SELECTED ASSESSMENT
              </p>
              <h2 className="mt-1 font-semibold text-slate-800">
                {currentAssessment.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Component:{" "}
                {currentAssessment.courseAssessmentComponentName || "Not assigned"}
              </p>
            </div>

            <div className="text-sm">
              <p className="text-slate-500">Maximum Marks</p>
              <p className="text-xl font-bold text-blue-700">
                {currentAssessment.maximumMarks}
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedAssessment && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
          {loadingStudents ? (
            <div className="p-8 text-center text-slate-500">
              Loading enrolled students...
            </div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No active enrolled students found for this assignment.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4">
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Student Marks
                  </h3>
                  <p className="text-xs text-slate-500">
                    {students.length} eligible students
                  </p>
                </div>

                <button
                  type="button"
                  onClick={saveMarks}
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Marks"}
                </button>
              </div>

              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-slate-700 text-white">
                    <th className="px-4 py-3">S.No</th>
                    <th className="px-4 py-3">Roll Number</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3 text-center">
                      Obtained Marks
                    </th>
                    <th className="px-4 py-3 text-center">
                      Maximum Marks
                    </th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {students.map((student, index) => (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">{index + 1}</td>

                      <td className="px-4 py-3">
                        {student.rollNumber || "-"}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-800">
                        {student.fullName}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={currentAssessment.maximumMarks}
                          step="0.01"
                          value={marks[student.id] ?? ""}
                          onChange={(e) =>
                            updateMark(student.id, e.target.value)
                          }
                          disabled={saving}
                          placeholder="Enter marks"
                          className="w-32 rounded-md border border-slate-300 p-2 text-center outline-none focus:border-blue-500 disabled:bg-slate-100"
                        />
                      </td>

                      <td className="px-4 py-3 text-center">
                        {currentAssessment.maximumMarks}
                      </td>

                      <td className="px-4 py-3 text-center">
                        {student.markId ? (
                          <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                            Saved
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end border-t border-slate-200 bg-slate-50 p-4">
                <button
                  type="button"
                  onClick={saveMarks}
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Marks"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default EnterMarks;



import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:5122/api";

export default function ManageAssessments({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [assessments, setAssessments] = useState([]);

  const [assignmentId, setAssignmentId] = useState("");
  const [componentId, setComponentId] = useState("");
  const [name, setName] = useState("");
  const [maximumMarks, setMaximumMarks] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const headers = {
    Authorization: `Bearer ${user?.token}`,
    "Content-Type": "application/json",
  };

  const selectedAssignment = assignments.find(
    (assignment) => String(assignment.id) === String(assignmentId)
  );

  const selectedScheme = useMemo(() => {
    if (!selectedAssignment?.academicTermId) return null;

    return schemes.find(
      (scheme) =>
        scheme.courseId === selectedAssignment.courseId &&
        scheme.academicTermId === selectedAssignment.academicTermId &&
        scheme.isActive
    ) || null;
  }, [selectedAssignment, schemes]);

  const selectedComponent = selectedScheme?.components?.find(
    (component) => String(component.id) === String(componentId)
  );

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError("");

      const [assignmentResponse, schemeResponse] = await Promise.all([
        fetch(`${API_BASE}/ClassAssignments`, { headers }),
        fetch(`${API_BASE}/CourseAssessmentSchemes`, { headers }),
      ]);

      if (!assignmentResponse.ok) {
        throw new Error(
          `Unable to load class assignments (${assignmentResponse.status}).`
        );
      }

      if (!schemeResponse.ok) {
        throw new Error(
          `Unable to load assessment schemes (${schemeResponse.status}).`
        );
      }

      const [assignmentData, schemeData] = await Promise.all([
        assignmentResponse.json(),
        schemeResponse.json(),
      ]);

      setAssignments(Array.isArray(assignmentData) ? assignmentData : []);
      setSchemes(Array.isArray(schemeData) ? schemeData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [user?.token]);

  useEffect(() => {
    if (!assignmentId) {
      setAssessments([]);
      setComponentId("");
      return;
    }

    let cancelled = false;

    async function loadAssessments() {
      try {
        setLoadingAssessments(true);
        setError("");
        setSuccess("");

        const response = await fetch(
          `${API_BASE}/Assessments/assignment/${assignmentId}`,
          { headers }
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load assessments (${response.status}).`
          );
        }

        const data = await response.json();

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
  }, [assignmentId, user?.token]);

  const createAssessment = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!assignmentId) {
      setError("Please select a class assignment.");
      return;
    }

    if (!name.trim()) {
      setError("Assessment name is required.");
      return;
    }

    if (!maximumMarks || Number(maximumMarks) <= 0) {
      setError("Enter valid maximum marks.");
      return;
    }

    if (selectedScheme && !componentId) {
      setError("Select an assessment component from the configured scheme.");
      return;
    }

    if (
      selectedComponent &&
      Number(maximumMarks) <= 0
    ) {
      setError("Maximum marks must be greater than zero.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        classAssignmentId: Number(assignmentId),
        name: name.trim(),
        maximumMarks: Number(maximumMarks),
        courseAssessmentComponentId: componentId
          ? Number(componentId)
          : null,
      };

      const response = await fetch(`${API_BASE}/Assessments`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.title ||
            `Unable to create assessment (${response.status}).`
        );
      }

      setSuccess("Assessment created successfully.");
      setName("");
      setMaximumMarks("");
      setComponentId("");

      const refreshResponse = await fetch(
        `${API_BASE}/Assessments/assignment/${assignmentId}`,
        { headers }
      );

      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json();
        setAssessments(Array.isArray(refreshed) ? refreshed : []);
      }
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
          Assessment Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Create assessments for class assignments using the configured course assessment scheme.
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

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          Select Class Assignment
        </h2>

        <label className="mb-2 block text-sm font-medium text-slate-700">
          Class Assignment
        </label>

        <select
          value={assignmentId}
          onChange={(event) => {
            setAssignmentId(event.target.value);
            setComponentId("");
            setName("");
            setMaximumMarks("");
            setError("");
            setSuccess("");
          }}
          disabled={loading}
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm"
        >
          <option value="">
            {loading ? "Loading assignments..." : "Select class assignment"}
          </option>

          {assignments.map((assignment) => (
            <option key={assignment.id} value={assignment.id}>
              {assignment.courseCode} - {assignment.courseName}
              {" ("}{assignment.sectionCode}{")"}
              {assignment.academicTermName
                ? ` - ${assignment.academicTermName}`
                : ""}
            </option>
          ))}
        </select>

        {selectedAssignment && (
          <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 text-sm md:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Course</p>
              <p className="font-medium text-slate-800">
                {selectedAssignment.courseCode}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Section</p>
              <p className="font-medium text-slate-800">
                {selectedAssignment.sectionCode}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Academic Term</p>
              <p className="font-medium text-slate-800">
                {selectedAssignment.academicTermName || "Not assigned"}
              </p>
            </div>
          </div>
        )}
      </div>

      {assignmentId && (
        <>
          {!selectedScheme ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No active assessment scheme was found for this course and academic term.
              Create its assessment scheme first to link assessments to configured components.
            </div>
          ) : (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <h2 className="font-semibold text-slate-800">
                Configured Assessment Components
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {selectedScheme.courseCode} · {selectedScheme.academicTermName}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedScheme.components?.map((component) => (
                  <span
                    key={component.id}
                    className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    {component.name}: {component.conductedMarks} marks ·{" "}
                    {component.weightage}%
                  </span>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={createAssessment}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-800">
              Create Assessment
            </h2>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Assessment Component
              </label>

              <select
                value={componentId}
                onChange={(event) => setComponentId(event.target.value)}
                disabled={!selectedScheme}
                required={Boolean(selectedScheme)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm disabled:bg-slate-100"
              >
                <option value="">
                  {selectedScheme
                    ? "Select configured component"
                    : "Assessment scheme not available"}
                </option>

                {selectedScheme?.components?.map((component) => (
                  <option key={component.id} value={component.id}>
                    {component.name} — {component.conductedMarks} marks
                  </option>
                ))}
              </select>
            </div>

            {selectedComponent && (
              <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                Component limit:{" "}
                <strong>{selectedComponent.conductedMarks} marks</strong>.
                The combined maximum marks of assessments linked to this
                component cannot exceed this limit for the assignment.
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Assessment Name
                </label>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Quiz 1, Project Presentation"
                  maxLength={100}
                  required
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Maximum Marks
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={selectedComponent?.conductedMarks || undefined}
                  value={maximumMarks}
                  onChange={(event) => setMaximumMarks(event.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || !assignmentId || !selectedScheme}
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Assessment"}
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h2 className="font-semibold text-slate-800">
                Existing Assessments
              </h2>
            </div>

            {loadingAssessments ? (
              <p className="p-6 text-sm text-slate-500">
                Loading assessments...
              </p>
            ) : assessments.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">
                No assessments have been created for this assignment.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-slate-700 text-white">
                    <tr>
                      <th className="p-3">Assessment</th>
                      <th className="p-3">Component</th>
                      <th className="p-3">Maximum Marks</th>
                      <th className="p-3">Students</th>
                      <th className="p-3">Marks Entered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {assessments.map((assessment) => (
                      <tr key={assessment.id}>
                        <td className="p-3 font-medium text-slate-800">
                          {assessment.name}
                        </td>
                        <td className="p-3">
                          {assessment.courseAssessmentComponentName || "—"}
                        </td>
                        <td className="p-3">{assessment.maximumMarks}</td>
                        <td className="p-3">{assessment.totalStudents}</td>
                        <td className="p-3">{assessment.marksEntered}</td>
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


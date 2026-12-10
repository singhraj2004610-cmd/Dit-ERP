
import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5122/api";

const emptyComponent = () => ({
  name: "",
  conductedMarks: "100",
  weightage: "100",
  displayOrder: 1,
});

const defaultCutoffs = [
  { minimumPercentage: 90, maximumPercentage: 100, grade: "A+", gradePoint: 10 },
  { minimumPercentage: 80, maximumPercentage: 90, grade: "A", gradePoint: 9 },
  { minimumPercentage: 70, maximumPercentage: 80, grade: "B+", gradePoint: 8 },
  { minimumPercentage: 60, maximumPercentage: 70, grade: "B", gradePoint: 7 },
  { minimumPercentage: 50, maximumPercentage: 60, grade: "C", gradePoint: 6 },
  { minimumPercentage: 40, maximumPercentage: 50, grade: "D", gradePoint: 5 },
  { minimumPercentage: 0, maximumPercentage: 40, grade: "F", gradePoint: 0 },
];

export default function ManageAssessmentSchemes({
  user,
  courses = [],
  academicTerms = [],
}) {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [courseId, setCourseId] = useState("");
  const [academicTermId, setAcademicTermId] = useState("");
  const [components, setComponents] = useState([
    { ...emptyComponent(), displayOrder: 1 },
  ]);
  const [gradeCutoffs, setGradeCutoffs] = useState(
    defaultCutoffs.map((item) => ({ ...item }))
  );

  const headers = {
    Authorization: `Bearer ${user?.token}`,
    "Content-Type": "application/json",
  };

  const loadSchemes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE}/CourseAssessmentSchemes`, {
        headers,
      });

      if (!response.ok) {
        throw new Error(`Unable to load schemes (${response.status}).`);
      }

      const data = await response.json();
      setSchemes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchemes();
  }, [user?.token]);

  const updateComponent = (index, field, value) => {
    setComponents((previous) =>
      previous.map((component, i) =>
        i === index ? { ...component, [field]: value } : component
      )
    );
  };

  const addComponent = () => {
    setComponents((previous) => [
      ...previous,
      { ...emptyComponent(), displayOrder: previous.length + 1 },
    ]);
  };

  const removeComponent = (index) => {
    setComponents((previous) =>
      previous
        .filter((_, i) => i !== index)
        .map((component, i) => ({
          ...component,
          displayOrder: i + 1,
        }))
    );
  };

  const updateCutoff = (index, field, value) => {
    setGradeCutoffs((previous) =>
      previous.map((cutoff, i) =>
        i === index ? { ...cutoff, [field]: value } : cutoff
      )
    );
  };

  const addCutoff = () => {
    setGradeCutoffs((previous) => [
      ...previous,
      {
        minimumPercentage: "",
        maximumPercentage: "",
        grade: "",
        gradePoint: "",
      },
    ]);
  };

  const removeCutoff = (index) => {
    setGradeCutoffs((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const totalWeightage = components.reduce(
    (total, component) => total + (Number(component.weightage) || 0),
    0
  );

  const saveScheme = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!courseId || !academicTermId) {
      setError("Please select a course and academic term.");
      return;
    }

    if (components.length === 0) {
      setError("Add at least one assessment component.");
      return;
    }

    if (totalWeightage !== 100) {
      setError(`Component weightages must total 100%. Current total: ${totalWeightage}%.`);
      return;
    }

    if (
      components.some(
        (component) =>
          !component.name.trim() ||
          Number(component.conductedMarks) <= 0 ||
          Number(component.weightage) <= 0
      )
    ) {
      setError("Complete every component with a name, conducted marks and weightage.");
      return;
    }

    if (
      gradeCutoffs.length === 0 ||
      gradeCutoffs.some(
        (cutoff) =>
          cutoff.grade.trim() === "" ||
          cutoff.minimumPercentage === "" ||
          cutoff.maximumPercentage === "" ||
          cutoff.gradePoint === ""
      )
    ) {
      setError("Complete all grade cutoff fields.");
      return;
    }

    const payload = {
      courseId: Number(courseId),
      academicTermId: Number(academicTermId),
      components: components.map((component, index) => ({
        name: component.name.trim(),
        conductedMarks: Number(component.conductedMarks),
        weightage: Number(component.weightage),
        displayOrder: index + 1,
      })),
      gradeCutoffs: gradeCutoffs.map((cutoff) => ({
        minimumPercentage: Number(cutoff.minimumPercentage),
        maximumPercentage: Number(cutoff.maximumPercentage),
        grade: cutoff.grade.trim(),
        gradePoint: Number(cutoff.gradePoint),
      })),
    };

    try {
      setSaving(true);

      const response = await fetch(`${API_BASE}/CourseAssessmentSchemes`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.title ||
            `Unable to create scheme (${response.status}).`
        );
      }

      setSuccess("Assessment scheme created successfully.");
      setCourseId("");
      setAcademicTermId("");
      setComponents([{ ...emptyComponent(), displayOrder: 1 }]);
      setGradeCutoffs(defaultCutoffs.map((item) => ({ ...item })));

      await loadSchemes();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const publishResults = async (scheme) => {
    const confirmed = window.confirm(
      `Publish results for ${scheme.courseCode} - ${scheme.courseName} (${scheme.academicTermName})? Students will be able to view their final results, and marks can no longer be changed.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE}/CourseAssessmentSchemes/${scheme.id}/publish`,
        {
          method: "PATCH",
          headers,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const missingIds = data.missingStudentIds?.length
          ? ` Missing student IDs: ${data.missingStudentIds.join(", ")}.`
          : "";

        throw new Error(
          (data.message || `Unable to publish results (${response.status}).`) +
            missingIds
        );
      }

      setSuccess(data.message || "Results published successfully.");
      await loadSchemes();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Assessment Scheme Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure course-specific assessment components, weightages and grading rules.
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

      <form
        onSubmit={saveScheme}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-800">
          Create Assessment Scheme
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Course
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            >
              <option value="">Select course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} - {course.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Academic Term
            </label>
            <select
              value={academicTermId}
              onChange={(e) => setAcademicTermId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            >
              <option value="">Select academic term</option>
              {academicTerms
                .filter((term) => term.isActive)
                .map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-800">
                Assessment Components
              </h3>
              <p className="text-xs text-slate-500">
                Add the components applicable to this course.
              </p>
            </div>
            <button
              type="button"
              onClick={addComponent}
              className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
            >
              + Add Component
            </button>
          </div>

          {components.map((component, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Component Name
                </label>
                <input
                  value={component.name}
                  onChange={(e) =>
                    updateComponent(index, "name", e.target.value)
                  }
                  placeholder="e.g. Quiz, Project, Lab"
                  required
                  className="w-full rounded-md border border-slate-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Conducted Marks
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={component.conductedMarks}
                  onChange={(e) =>
                    updateComponent(index, "conductedMarks", e.target.value)
                  }
                  required
                  className="w-full rounded-md border border-slate-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Weightage (%)
                </label>
                <input
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  value={component.weightage}
                  onChange={(e) =>
                    updateComponent(index, "weightage", e.target.value)
                  }
                  required
                  className="w-full rounded-md border border-slate-300 p-2 text-sm"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => removeComponent(index)}
                  disabled={components.length === 1}
                  className="w-full rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          <div className="text-right text-sm font-semibold text-slate-700">
            Total Weightage:{" "}
            <span className={totalWeightage === 100 ? "text-green-600" : "text-red-600"}>
              {totalWeightage.toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-800">
                Grade Cutoffs
              </h3>
              <p className="text-xs text-slate-500">
                Define the percentage ranges and corresponding grades.
              </p>
            </div>
            <button
              type="button"
              onClick={addCutoff}
              className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
            >
              + Add Grade
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Minimum %</th>
                  <th className="p-3">Maximum %</th>
                  <th className="p-3">Grade</th>
                  <th className="p-3">Grade Point</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {gradeCutoffs.map((cutoff, index) => (
                  <tr key={index}>
                    {[
                      ["minimumPercentage", "number"],
                      ["maximumPercentage", "number"],
                      ["grade", "text"],
                      ["gradePoint", "number"],
                    ].map(([field, type]) => (
                      <td key={field} className="p-2">
                        <input
                          type={type}
                          step={type === "number" ? "0.01" : undefined}
                          value={cutoff[field]}
                          onChange={(e) =>
                            updateCutoff(index, field, e.target.value)
                          }
                          required
                          className="w-full rounded-md border border-slate-300 p-2"
                        />
                      </td>
                    ))}
                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => removeCutoff(index)}
                        disabled={gradeCutoffs.length === 1}
                        className="text-red-600 disabled:opacity-40"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Creating Scheme..." : "Create Assessment Scheme"}
        </button>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800">
            Existing Assessment Schemes
          </h2>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading schemes...</p>
        ) : schemes.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No assessment schemes have been created yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-700 text-white">
                <tr>
                  <th className="p-3">Course</th>
                  <th className="p-3">Academic Term</th>
                  <th className="p-3">Components</th>
                  <th className="p-3">Weightage</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Results</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {schemes.map((scheme) => (
                  <tr key={scheme.id}>
                    <td className="p-3">
                      <div className="font-medium">{scheme.courseCode}</div>
                      <div className="text-xs text-slate-500">
                        {scheme.courseName}
                      </div>
                    </td>
                    <td className="p-3">
                      {scheme.academicYearName
                        ? `${scheme.academicYearName} - `
                        : ""}
                      {scheme.academicTermName}
                    </td>
                    <td className="p-3">
                      <div className="space-y-1">
                        {scheme.components?.map((component) => (
                          <div key={component.id} className="text-xs">
                            {component.name} ({component.conductedMarks} marks)
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">{scheme.totalWeightage}%</td>
                    <td className="p-3">
                      {scheme.isActive ? "Active" : "Inactive"}
                    </td>
                    <td className="p-3">
                      {scheme.isResultsPublished ? (
                        <span className="font-semibold text-green-700">
                          Published
                        </span>
                      ) : (
                        <div className="space-y-2">
                          <span className="block text-amber-700">
                            Unpublished
                          </span>
                          <button
                            type="button"
                            onClick={() => publishResults(scheme)}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Publish Results
                          </button>
                        </div>
                      )}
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



import { useEffect, useMemo, useState } from "react";

function ManageCurriculumCourses({
  user,
  curricula = [],
  courses = [],
}) {
  const [selectedCurriculumId, setSelectedCurriculumId] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    courseId: "",
    semesterNumber: 1,
    isMandatory: true,
  };

  const [form, setForm] = useState(emptyForm);

  const token = user?.token;

  useEffect(() => {
    if (curricula.length > 0 && !selectedCurriculumId) {
      setSelectedCurriculumId(String(curricula[0].id));
    }
  }, [curricula, selectedCurriculumId]);

  useEffect(() => {
    if (!selectedCurriculumId || !token) {
      setAssignments([]);
      return;
    }

    const fetchAssignments = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `http://localhost:5122/api/CurriculumCourses/curriculum/${selectedCurriculumId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load curriculum courses. Status: ${response.status}`
          );
        }

        const data = await response.json();
        setAssignments(data);
      } catch (err) {
        setError(err.message || "Unable to load curriculum courses.");
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, [selectedCurriculumId, token]);

  const selectedCurriculum = curricula.find(
    (item) => String(item.id) === selectedCurriculumId
  );

  const availableCourses = useMemo(() => {
    const assignedIds = assignments.map((item) => item.courseId);

    return courses.filter(
      (course) =>
        !assignedIds.includes(Number(course.id)) ||
        Number(course.id) === Number(editingAssignment?.courseId)
    );
  }, [courses, assignments, editingAssignment]);

  const groupedAssignments = useMemo(() => {
    return assignments.reduce((groups, assignment) => {
      const semester = assignment.semesterNumber;

      if (!groups[semester]) {
        groups[semester] = [];
      }

      groups[semester].push(assignment);
      return groups;
    }, {});
  }, [assignments]);

  const closeForm = () => {
    setShowForm(false);
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (assignment) => {
    setEditingAssignment(assignment);
    setForm({
      courseId: String(assignment.courseId),
      semesterNumber: assignment.semesterNumber,
      isMandatory: assignment.isMandatory,
    });
    setFormError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedCurriculumId) {
      setFormError("Please select a curriculum.");
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      courseId: Number(form.courseId),
      semesterNumber: Number(form.semesterNumber),
      isMandatory: form.isMandatory,
    };

    try {
      const url = editingAssignment
        ? `http://localhost:5122/api/CurriculumCourses/${editingAssignment.id}`
        : `http://localhost:5122/api/CurriculumCourses/${selectedCurriculumId}`;

      const response = await fetch(url, {
        method: editingAssignment ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save course assignment.");
      }

      const savedAssignment = await response.json();

      setAssignments((prev) =>
        editingAssignment
          ? prev.map((item) =>
              item.id === editingAssignment.id ? savedAssignment : item
            )
          : [...prev, savedAssignment]
      );

      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (assignment) => {
    const confirmed = window.confirm(
      `Remove ${assignment.courseCode} - ${assignment.courseName} from this curriculum?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/CurriculumCourses/${assignment.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to remove course assignment.");
      }

      setAssignments((prev) =>
        prev.filter((item) => item.id !== assignment.id)
      );
    } catch (err) {
      alert(err.message || "Unable to remove course assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Curriculum Course Assignment
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Organize courses into semesters within each curriculum.
          </p>
        </div>

        <button
          onClick={openAddForm}
          disabled={!selectedCurriculumId}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Assign Course
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Select Curriculum
        </label>

        <select
          value={selectedCurriculumId}
          onChange={(e) => setSelectedCurriculumId(e.target.value)}
          className="w-full max-w-xl rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        >
          <option value="">Select a curriculum</option>
          {curricula.map((curriculum) => (
            <option key={curriculum.id} value={curriculum.id}>
              {curriculum.name} - {curriculum.version}
            </option>
          ))}
        </select>

        {selectedCurriculum && (
          <p className="mt-3 text-sm text-slate-500">
            Program: {selectedCurriculum.programName}
          </p>
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white py-12 text-center text-slate-500">
          Loading curriculum courses...
        </div>
      ) : !selectedCurriculumId ? (
        <div className="rounded-xl border bg-white py-12 text-center text-slate-500">
          Please create a curriculum first.
        </div>
      ) : assignments.length === 0 ? (
        <div className="rounded-xl border bg-white py-12 text-center">
          <h3 className="font-semibold text-slate-700">
            No courses assigned yet
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Assign courses to this curriculum to organize its semesters.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.keys(groupedAssignments)
            .sort((a, b) => Number(a) - Number(b))
            .map((semester) => {
              const semesterCourses = groupedAssignments[semester];
              const totalCredits = semesterCourses.reduce(
                (total, item) => total + item.credits,
                0
              );

              return (
                <div
                  key={semester}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-5 py-4">
                    <h3 className="font-semibold text-slate-800">
                      Semester {semester}
                    </h3>
                    <span className="text-sm text-slate-500">
                      {semesterCourses.length} course(s) · {totalCredits} credits
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {semesterCourses.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-blue-700">
                              {assignment.courseCode}
                            </span>
                            <span className="text-xs text-slate-500">
                              {assignment.credits} credits
                            </span>
                            <span
                              className={`rounded-full px-2 py-1 text-xs ${
                                assignment.isMandatory
                                  ? "bg-green-50 text-green-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {assignment.isMandatory
                                ? "Mandatory"
                                : "Optional"}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-700">
                            {assignment.courseName}
                          </p>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => openEditForm(assignment)}
                            className="text-sm font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(assignment)}
                            className="text-sm font-medium text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingAssignment ? "Edit Course Assignment" : "Assign Course"}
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
                  Course
                </label>
                <select
                  name="courseId"
                  value={form.courseId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Course</option>
                  {availableCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </option>
                  ))}
                </select>
                {availableCourses.length === 0 && (
                  <p className="mt-1 text-xs text-amber-600">
                    No unassigned courses are available.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Semester
                </label>
                <select
                  name="semesterNumber"
                  value={form.semesterNumber}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {Array.from({ length: 8 }, (_, i) => i + 1).map(
                    (semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    )
                  )}
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isMandatory"
                  checked={form.isMandatory}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Mandatory course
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
                  disabled={saving || availableCourses.length === 0}
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingAssignment
                      ? "Update Assignment"
                      : "Assign Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageCurriculumCourses;

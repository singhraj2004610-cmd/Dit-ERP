
import { useEffect, useMemo, useState } from "react";

function ManageClassAssignments({
  user,
  faculty = [],
  courses = [],
  sections = [],
  academicTerms = [],
}) {
  const emptyForm = {
    teacherId: "",
    courseId: "",
    sectionId: "",
    academicTermId: "",
  };

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const token = user?.token;

  const activeFaculty = useMemo(
    () => faculty.filter((teacher) => teacher.isActive !== false),
    [faculty]
  );

  const activeCourses = useMemo(
    () => courses.filter((course) => course.isActive !== false),
    [courses]
  );

  const activeSections = useMemo(
    () => sections.filter((section) => section.isActive !== false),
    [sections]
  );

  const activeTerms = useMemo(
    () => academicTerms.filter((term) => term.isActive),
    [academicTerms]
  );

  const fetchAssignments = async () => {
    try {
      if (!token) {
        throw new Error("Admin authentication token is missing.");
      }

      setLoading(true);

      const response = await fetch(
        "http://localhost:5122/api/ClassAssignments",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Unable to load class assignments. Status: ${response.status}`
        );
      }

      const data = await response.json();
      setAssignments(data);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load class assignments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, [token]);

  const visibleAssignments = useMemo(() => {
    const q = query.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesTerm =
        !termFilter ||
        String(assignment.academicTermId) === String(termFilter);

      const searchableValues = [
        assignment.teacherName,
        assignment.employeeId,
        assignment.courseCode,
        assignment.courseName,
        assignment.sectionCode,
        assignment.departmentName,
        assignment.academicTermName,
      ];

      const matchesSearch = searchableValues.some((value) =>
        String(value ?? "").toLowerCase().includes(q)
      );

      return matchesTerm && matchesSearch;
    });
  }, [assignments, query, termFilter]);

  const closeForm = () => {
    setShowForm(false);
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingAssignment(null);

    setForm({
      ...emptyForm,
      academicTermId: activeTerms.length
        ? String(
            activeTerms.find((term) => term.isCurrent)?.id ??
              activeTerms[0].id
          )
        : "",
    });

    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (assignment) => {
    setEditingAssignment(assignment);

    setForm({
      teacherId: String(assignment.teacherId),
      courseId: String(assignment.courseId),
      sectionId: String(assignment.sectionId),
      academicTermId: String(assignment.academicTermId ?? ""),
    });

    setFormError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    if (
      !form.teacherId ||
      !form.courseId ||
      !form.sectionId ||
      !form.academicTermId
    ) {
      setFormError("Please select a teacher, course, section, and active academic term.");
      setSaving(false);
      return;
    }

    const selectedTerm = activeTerms.find(
      (term) => String(term.id) === String(form.academicTermId)
    );

    if (!selectedTerm) {
      setFormError("Please select an active academic term.");
      setSaving(false);
      return;
    }

    const payload = {
      teacherId: Number(form.teacherId),
      courseId: Number(form.courseId),
      sectionId: Number(form.sectionId),
      academicTermId: Number(form.academicTermId),
    };

    try {
      const response = await fetch(
        editingAssignment
          ? `http://localhost:5122/api/ClassAssignments/${editingAssignment.id}`
          : "http://localhost:5122/api/ClassAssignments",
        {
          method: editingAssignment ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save class assignment.");
      }

      await fetchAssignments();
      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (assignment) => {
    const confirmed = window.confirm(
      `Delete the assignment for ${assignment.courseCode} - ${assignment.sectionCode} (${assignment.academicTermName})?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/ClassAssignments/${assignment.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to delete class assignment.");
      }

      setAssignments((prev) =>
        prev.filter((item) => item.id !== assignment.id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete class assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Class Assignment Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Assign teachers and courses to sections for active academic terms.
          </p>
        </div>

        <button
          onClick={openAddForm}
          disabled={
            activeFaculty.length === 0 ||
            activeCourses.length === 0 ||
            activeSections.length === 0 ||
            activeTerms.length === 0
          }
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Class Assignment
        </button>
      </div>

      {activeTerms.length === 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          Create and activate an academic term before assigning classes.
        </p>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search teacher, course, section..."
              className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500 sm:max-w-md"
            />

            <select
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            >
              <option value="">All Academic Terms</option>
              {academicTerms.map((term) => (
                <option key={term.id} value={term.id}>
                  {term.name}
                </option>
              ))}
            </select>
          </div>

          <span className="text-sm text-slate-500">
            {visibleAssignments.length} assignment(s)
          </span>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading class assignments...
          </p>
        ) : visibleAssignments.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No class assignments found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Teacher</th>
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Academic Term</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleAssignments.map((assignment) => (
                  <tr key={assignment.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {assignment.teacherName}
                    </td>

                    <td className="px-4 py-3">
                      {assignment.employeeId}
                    </td>

                    <td className="px-4 py-3">
                      <span className="font-medium">
                        {assignment.courseCode}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {assignment.courseName}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {assignment.sectionCode}
                    </td>

                    <td className="px-4 py-3">
                      {assignment.departmentName}
                    </td>

                    <td className="px-4 py-3">
                      {assignment.academicTermName || "—"}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEditForm(assignment)}
                        className="mr-3 font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(assignment)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingAssignment
                  ? "Edit Class Assignment"
                  : "Add Class Assignment"}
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
                  Teacher
                </label>

                <select
                  name="teacherId"
                  value={form.teacherId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Teacher</option>
                  {activeFaculty.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.fullName} ({teacher.employeeId})
                    </option>
                  ))}
                </select>
              </div>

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
                  {activeCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Section
                </label>

                <select
                  name="sectionId"
                  value={form.sectionId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Section</option>
                  {activeSections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Academic Term
                </label>

                <select
                  name="academicTermId"
                  value={form.academicTermId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Active Academic Term</option>
                  {activeTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.name} - {term.academicYearName}
                    </option>
                  ))}
                </select>
              </div>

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
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingAssignment
                      ? "Update Assignment"
                      : "Create Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageClassAssignments;

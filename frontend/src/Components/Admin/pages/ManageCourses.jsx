
import { useMemo, useState } from "react";

function ManageCourses({
  user,
  courses = [],
  setCourses,
  departments = [],
  loading = false,
  error = "",
}) {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const emptyForm = {
    code: "",
    name: "",
    semester: 1,
    credits: 4,
    departmentId: "",
  };

  const [form, setForm] = useState(emptyForm);

  const token = user?.token;

  const visibleCourses = useMemo(() => {
    const q = query.trim().toLowerCase();

    return courses.filter((course) =>
      [
        course.code,
        course.name,
        course.departmentName,
        String(course.semester),
      ].some((value) => String(value ?? "").toLowerCase().includes(q))
    );
  }, [courses, query]);

  const closeForm = () => {
    setShowForm(false);
    setEditingCourse(null);
    setForm(emptyForm);
    setFormError("");
  };

  const openAddForm = () => {
    setEditingCourse(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (course) => {
    setEditingCourse(course);
    setForm({
      code: course.code ?? "",
      name: course.name ?? "",
      semester: course.semester ?? 1,
      credits: course.credits ?? 4,
      departmentId: String(course.departmentId ?? ""),
    });
    setFormError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      semester: Number(form.semester),
      credits: Number(form.credits),
      departmentId: Number(form.departmentId),
    };

    try {
      const response = await fetch(
        editingCourse
          ? `http://localhost:5122/api/Courses/${editingCourse.id}`
          : "http://localhost:5122/api/Courses",
        {
          method: editingCourse ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save course.");
      }

      const savedCourse = await response.json();

      setCourses((prev) =>
        editingCourse
          ? prev.map((course) =>
              course.id === editingCourse.id ? savedCourse : course
            )
          : [...prev, savedCourse]
      );

      closeForm();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${course.code} - ${course.name}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5122/api/Courses/${course.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to delete course.");
      }

      setCourses((prev) =>
        prev.filter((item) => item.id !== course.id)
      );
    } catch (err) {
      alert(err.message || "Unable to delete course.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Manage Courses
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create, update and manage academic courses.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          + Add Course
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by course code, name or department..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500 sm:max-w-md"
          />

          <span className="text-sm text-slate-500">
            {visibleCourses.length} course(s)
          </span>
        </div>

        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading courses...
          </p>
        ) : visibleCourses.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No courses found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Course Name</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Semester</th>
                  <th className="px-4 py-3">Credits</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      {course.code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {course.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {course.departmentName || "-"}
                    </td>
                    <td className="px-4 py-3">{course.semester}</td>
                    <td className="px-4 py-3">{course.credits}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEditForm(course)}
                        className="mr-3 font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(course)}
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
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">
                {editingCourse ? "Edit Course" : "Add New Course"}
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
                  Course Code
                </label>
                <input
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  maxLength={20}
                  required
                  placeholder="e.g. CS102"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Course Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={150}
                  required
                  placeholder="Enter course name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Semester
                  </label>
                  <select
                    name="semester"
                    value={form.semester}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(
                      (semester) => (
                        <option key={semester} value={semester}>
                          Semester {semester}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Credits
                  </label>
                  <input
                    type="number"
                    name="credits"
                    min="1"
                    max="30"
                    value={form.credits}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Department
                </label>
                <select
                  name="departmentId"
                  value={form.departmentId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Select Department</option>
                  {departments.map((department) => (
                    <option
                      key={department.departmentId}
                      value={department.departmentId}
                    >
                      {department.departmentName} (
                      {department.departmentCode})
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
                    : editingCourse
                      ? "Update Course"
                      : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageCourses;

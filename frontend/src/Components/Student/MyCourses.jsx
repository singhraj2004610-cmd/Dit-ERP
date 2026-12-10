
import { useEffect, useMemo, useState } from "react";
import ViewMarks from "./ViewMarks";

const API_BASE = "http://localhost:5122/api";

function MyCourses({ user }) {
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [marks, setMarks] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);

  const [selectedScheme, setSelectedScheme] = useState(null);
  const [schemeLoading, setSchemeLoading] = useState(false);
  const [schemeError, setSchemeError] = useState("");

  const token = user?.token;

  useEffect(() => {
    if (!token) {
      setError("Your login session is unavailable. Please log in again.");
      setLoading(false);
      return;
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [profileResponse, coursesResponse, marksResponse] =
          await Promise.all([
            fetch(`${API_BASE}/Students/me`, { headers }),
            fetch(`${API_BASE}/StudentCourses/my-courses`, { headers }),
            fetch(`${API_BASE}/Marks/my`, { headers }),
          ]);

        if (!profileResponse.ok) {
          throw new Error("Unable to load your student profile.");
        }

        if (!coursesResponse.ok) {
          throw new Error("Unable to load your enrolled courses.");
        }

        if (!marksResponse.ok) {
          throw new Error("Unable to load your published results.");
        }

        const profileData = await profileResponse.json();
        const coursesData = await coursesResponse.json();
        const marksData = await marksResponse.json();

        const publishedMarks = Array.isArray(marksData) ? marksData : [];

        const mergedCourses = (
          Array.isArray(coursesData) ? coursesData : []
        ).map((course) => {
          const result = publishedMarks.find(
            (item) =>
              item.classAssignmentId === course.classAssignmentId
          );

          return {
            ...course,
            result: result || null,
            courseStatus: result
              ? result.resultStatus
              : course.isResultsPublished
                ? "Results Pending"
                : "In Progress",
          };
        });

        setProfile(profileData);
        setCourses(mergedCourses);
        setMarks(publishedMarks);
      } catch (err) {
        setError(err.message || "Something went wrong while loading courses.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token]);

  const filteredCourses = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return courses;

    return courses.filter((course) =>
      [
        course.courseCode,
        course.courseName,
        course.academicYearName,
        course.academicSession,
        course.bucketName,
        course.courseCoordinator,
      ]
        .filter(Boolean)
        .some((item) => item.toLowerCase().includes(value))
    );
  }, [courses, search]);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(`${date}T00:00:00`);

    return Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleDateString();
  };

  const openScheme = async (course) => {
    setSelectedScheme(null);
    setSchemeError("");
    setSchemeLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/CourseAssessmentSchemes/course/${course.courseId}/term/${course.academicTermId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || "No assessment scheme is available for this course."
        );
      }

      const data = await response.json();
      setSelectedScheme(data);
    } catch (err) {
      setSchemeError(err.message);
    } finally {
      setSchemeLoading(false);
    }
  };

 const openMarks = async (course) => {
  if (!course.result) return;

  try {
    const response = await fetch(
      `${API_BASE}/CourseAssessmentSchemes/course/${course.courseId}/term/${course.academicTermId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Unable to load this course's grade cutoffs.");
    }

    const scheme = await response.json();

    setSelectedCourse({
      ...course,
      scheme,
    });

    setSelectedResult(course.result);
  } catch (err) {
    window.alert(err.message);
  }
};

  const closeMarks = () => {
    setSelectedCourse(null);
    setSelectedResult(null);
  };

  const closeScheme = () => {
    setSelectedScheme(null);
    setSchemeError("");
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        Loading your courses...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold text-gray-800">
          Student Profile
        </h2>

        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-gray-500">ERP ID</p>
            <p className="font-semibold text-gray-800">
              {profile?.sapId || profile?.rollNumber || "—"}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Student Name</p>
            <p className="font-semibold text-gray-800">
              {profile?.fullName || "—"}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Program</p>
            <p className="font-semibold text-gray-800">
              {profile?.programName || "—"}
            </p>
          </div>

          <div>
            <p className="text-gray-500">Specialization</p>
            <p className="font-semibold text-gray-800">
              {profile?.specializationName || "Not assigned"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              My Courses
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your enrolled courses and published results.
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 md:w-72"
          />
        </div>

        <div className="mb-4 text-sm text-gray-600">
          Total enrolled courses:{" "}
          <span className="font-semibold">{courses.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-gray-100 text-gray-700">
                {[
                  "S.No",
                  "Academic Year",
                  "Academic Session",
                  "Semester",
                  "Course Code",
                  "Course Name",
                  "Bucket Name",
                  "Credits",
                  "Course Coordinator",
                  "Register Date",
                  "Assessment Scheme",
                  "Course Status",
                  "View Marks",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="border-b px-3 py-3 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredCourses.length === 0 ? (
                <tr>
                  <td
                    colSpan="13"
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    {courses.length === 0
                      ? "You are not enrolled in any courses yet."
                      : "No courses match your search."}
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course, index) => (
                  <tr
                    key={course.enrollmentId}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="px-3 py-3">{index + 1}</td>
                    <td className="px-3 py-3">
                      {course.academicYearName}
                    </td>
                    <td className="px-3 py-3">
                      {course.academicSession}
                    </td>
                    <td className="px-3 py-3">{course.semester}</td>
                    <td className="px-3 py-3 font-medium">
                      {course.courseCode}
                    </td>
                    <td className="px-3 py-3">{course.courseName}</td>
                    <td className="px-3 py-3">
                      {course.bucketName || "—"}
                    </td>
                    <td className="px-3 py-3">
                      {course.courseCredits}
                    </td>
                    <td className="px-3 py-3">
                      {course.courseCoordinator}
                    </td>
                    <td className="px-3 py-3">
                      {formatDate(course.registrationDate)}
                    </td>

                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => openScheme(course)}
                        className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        VIEW SCHEME
                      </button>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                          course.courseStatus === "Completed"
                            ? "bg-green-100 text-green-700"
                            : course.courseStatus === "Failed"
                              ? "bg-red-100 text-red-700"
                              : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {course.courseStatus}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={!course.result}
                        onClick={() => openMarks(course)}
                        className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                      >
                        VIEW MARKS
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(schemeLoading || schemeError || selectedScheme) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-800">
                Assessment Scheme
              </h3>

              <button
                type="button"
                onClick={closeScheme}
                className="text-2xl text-gray-500 hover:text-gray-800"
              >
                ×
              </button>
            </div>

            {schemeLoading ? (
              <p className="py-8 text-center text-gray-500">
                Loading assessment scheme...
              </p>
            ) : schemeError ? (
              <p className="rounded-lg bg-red-50 p-4 text-red-700">
                {schemeError}
              </p>
            ) : selectedScheme ? (
              <>
                <div className="mb-4">
                  <p className="font-semibold text-gray-800">
                    {selectedScheme.courseCode} -{" "}
                    {selectedScheme.courseName}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedScheme.academicTermName} |{" "}
                    {selectedScheme.academicYearName}
                  </p>
                </div>

                <h4 className="mb-2 font-semibold text-gray-700">
                  Assessment Components
                </h4>

                <div className="overflow-x-auto">
                  <table className="mb-6 w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-3 text-left">Component</th>
                        <th className="p-3 text-left">Conducted Marks</th>
                        <th className="p-3 text-left">Weightage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedScheme.components || []).map((component) => (
                        <tr key={component.id} className="border-b">
                          <td className="p-3">{component.name}</td>
                          <td className="p-3">
                            {component.conductedMarks}
                          </td>
                          <td className="p-3">
                            {component.weightage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h4 className="mb-2 font-semibold text-gray-700">
                  Grade Cutoffs
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-3 text-left">Minimum %</th>
                        <th className="p-3 text-left">Maximum %</th>
                        <th className="p-3 text-left">Grade</th>
                        <th className="p-3 text-left">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedScheme.gradeCutoffs || []).map((cutoff) => (
                        <tr key={cutoff.id} className="border-b">
                          <td className="p-3">
                            {cutoff.minimumPercentage}
                          </td>
                          <td className="p-3">
                            {cutoff.maximumPercentage}
                          </td>
                          <td className="p-3 font-semibold">
                            {cutoff.grade}
                          </td>
                          <td className="p-3">{cutoff.gradePoint}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}

            <div className="mt-6 text-right">
              <button
                type="button"
                onClick={closeScheme}
                className="rounded-lg bg-gray-700 px-5 py-2 text-white hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCourse && selectedResult && (
        <ViewMarks
          course={selectedCourse}
          result={selectedResult}
          onClose={closeMarks}
        />
      )}
    </div>
  );
}

export default MyCourses;

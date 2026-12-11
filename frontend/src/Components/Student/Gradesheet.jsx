import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:5122/api";

function GradeSheet({ user }) {
  const [profile, setProfile] = useState(null);
  const [marks, setMarks] = useState([]);
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      if (!user?.token) {
        setError("Your login session is unavailable. Please log in again.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const headers = {
          Authorization: `Bearer ${user.token}`,
          "Content-Type": "application/json",
        };

        const [profileResponse, marksResponse] = await Promise.all([
          fetch(`${API_BASE}/Students/me`, { headers }),
          fetch(`${API_BASE}/Marks/my`, { headers }),
        ]);

        if (!profileResponse.ok) {
          throw new Error("Unable to load your student profile.");
        }

        if (!marksResponse.ok) {
          throw new Error("Unable to load your published results.");
        }

        const [profileData, marksData] = await Promise.all([
          profileResponse.json(),
          marksResponse.json(),
        ]);

        setProfile(profileData);
        setMarks(Array.isArray(marksData) ? marksData : []);
      } catch (err) {
        setError(err.message || "Unable to load grade sheet data.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user?.token]);

  const academicYears = useMemo(
    () =>
      [...new Set(marks.map((item) => item.academicYearName).filter(Boolean))],
    [marks]
  );

  const semesters = useMemo(
    () =>
      [
        ...new Set(
          marks
            .filter((item) => item.academicYearName === academicYear)
            .map((item) => item.semesterNumber)
            .filter((item) => item != null)
        ),
      ].sort((a, b) => a - b),
    [marks, academicYear]
  );

  const semesterResults = useMemo(
    () =>
      marks
        .filter(
          (item) =>
            item.academicYearName === academicYear &&
            Number(item.semesterNumber) === Number(semester)
        )
        .sort((a, b) => a.courseCode.localeCompare(b.courseCode)),
    [marks, academicYear, semester]
  );

  const totalCredits = semesterResults.reduce(
    (sum, item) => sum + Number(item.courseCredits || 0),
    0
  );

  const earnedGradePoints = semesterResults.reduce(
    (sum, item) =>
      sum +
      Number(item.courseCredits || 0) * Number(item.gradePoint || 0),
    0
  );

  const sgpa =
    totalCredits > 0
      ? (earnedGradePoints / totalCredits).toFixed(2)
      : "—";

  const generateGradeSheet = () => {
    if (!academicYear || !semester) {
      setError("Please select both Academic Year and Semester.");
      setGenerated(false);
      return;
    }

    setError("");
    setGenerated(true);
  };

  return (
    <div className="border">
      <div className="flex flex-wrap p-6 gap-10 justify-center items-end">
        <div className="flex flex-col">
          <label htmlFor="year">Academic Year:</label>
          <select
            id="year"
            value={academicYear}
            onChange={(e) => {
              setAcademicYear(e.target.value);
              setSemester("");
              setGenerated(false);
              setError("");
            }}
            className="border rounded-sm p-2"
            disabled={loading}
          >
            <option value="">--Select Year--</option>
            {academicYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="semester">Semester:</label>
          <select
            id="semester"
            value={semester}
            onChange={(e) => {
              setSemester(e.target.value);
              setGenerated(false);
              setError("");
            }}
            className="border rounded-sm p-2"
            disabled={!academicYear || loading}
          >
            <option value="">--Select Semester--</option>
            {semesters.map((number) => (
              <option key={number} value={number}>
                Semester {number}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={generateGradeSheet}
          disabled={loading}
          className="w-30 h-10 text-white border rounded-sm bg-blue-400 disabled:opacity-50"
        >
          Generate
        </button>
      </div>

      <div className="border m-6 p-4 min-h-[400px]">
        <h3 className="bg-blue-600 text-white text-center">
          Grade Sheet
        </h3>

        {loading ? (
          <p className="text-slate-400 text-center p-6">
            Loading grade sheet data...
          </p>
        ) : error ? (
          <p className="text-red-500 text-center p-6">{error}</p>
        ) : !generated ? (
          <p className="text-slate-400 text-center p-6">
            Choose Year and Semester to Get Grade Card
          </p>
        ) : semesterResults.length === 0 ? (
          <p className="text-slate-400 text-center p-6">
            No published results found for the selected year and semester.
          </p>
        ) : (
          <div className="mt-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold">
                DIT UNIVERSITY
              </h2>
              <p className="font-semibold">GRADE CARD</p>
              <p>
                Academic Year: {academicYear} | Semester: {semester}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 text-sm">
              <p>
                <strong>Student Name:</strong>{" "}
                {profile?.fullName || "—"}
              </p>
              <p>
                <strong>ERP ID:</strong> {profile?.sapId || "—"}
              </p>
              <p>
                <strong>Roll Number:</strong>{" "}
                {profile?.rollNumber || "—"}
              </p>
              <p>
                <strong>Program:</strong>{" "}
                {profile?.programCode || profile?.programName || "—"}
              </p>
              <p>
                <strong>Specialization:</strong>{" "}
                {profile?.specializationName || "Not assigned"}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border text-sm">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border p-2">S.No</th>
                    <th className="border p-2">Course Code</th>
                    <th className="border p-2">Course Name</th>
                    <th className="border p-2">Credits</th>
                    <th className="border p-2">Marks</th>
                    <th className="border p-2">Grade</th>
                    <th className="border p-2">Grade Point</th>
                    <th className="border p-2">Result</th>
                  </tr>
                </thead>

                <tbody>
                  {semesterResults.map((item, index) => (
                    <tr key={item.enrollmentId}>
                      <td className="border p-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border p-2">
                        {item.courseCode}
                      </td>
                      <td className="border p-2">
                        {item.courseName}
                      </td>
                      <td className="border p-2 text-center">
                        {item.courseCredits}
                      </td>
                      <td className="border p-2 text-center">
                        {Number(item.obtainedMarks).toFixed(2)}
                      </td>
                      <td className="border p-2 text-center font-semibold">
                        {item.grade || "—"}
                      </td>
                      <td className="border p-2 text-center">
                        {item.gradePoint ?? "—"}
                      </td>
                      <td className="border p-2 text-center">
                        {item.resultStatus}
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr className="bg-slate-100 font-semibold">
                    <td className="border p-2" colSpan={3}>
                      Total
                    </td>
                    <td className="border p-2 text-center">
                      {totalCredits}
                    </td>
                    <td className="border p-2 text-center">
                      {semesterResults
                        .reduce(
                          (sum, item) =>
                            sum + Number(item.obtainedMarks || 0),
                          0
                        )
                        .toFixed(2)}
                    </td>
                    <td className="border p-2" colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-8 mt-6 font-semibold">
              <p>Total Credits: {totalCredits}</p>
              <p>SGPA: {sgpa}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GradeSheet;
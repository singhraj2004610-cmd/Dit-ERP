
import { useState, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:5122/api";

function PerformanceIndices({ user }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const loadData = useCallback(async () => {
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

      const [profileData, coursesData, marksData] = await Promise.all([
        profileResponse.json(),
        coursesResponse.json(),
        marksResponse.json(),
      ]);

      setProfile(profileData);
      setCourses(Array.isArray(coursesData) ? coursesData : []);
      setMarks(Array.isArray(marksData) ? marksData : []);
    } catch (err) {
      setError(err.message || "Unable to load performance indices.");
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formattedDateTime = currentTime.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const courseByAssignment = new Map(
    courses.map((course) => [course.classAssignmentId, course])
  );

  const publishedResults = marks.filter((result) =>
    courseByAssignment.has(result.classAssignmentId)
  );

  const gradedResults = publishedResults.filter(
    (result) =>
      result.gradePoint !== null &&
      result.gradePoint !== undefined
  );

  const gradedCredits = gradedResults.reduce((total, result) => {
    const course = courseByAssignment.get(result.classAssignmentId);
    return total + Number(course?.courseCredits || 0);
  }, 0);

  const weightedGradePoints = gradedResults.reduce((total, result) => {
    const course = courseByAssignment.get(result.classAssignmentId);
    return (
      total +
      Number(result.gradePoint) * Number(course?.courseCredits || 0)
    );
  }, 0);

  const cgpa =
    gradedCredits > 0
      ? (weightedGradePoints / gradedCredits).toFixed(2)
      : "—";

  const earnedCredits = publishedResults.reduce((total, result) => {
    const course = courseByAssignment.get(result.classAssignmentId);

    return result.resultStatus === "Completed"
      ? total + Number(course?.courseCredits || 0)
      : total;
  }, 0);

  const qualifyingCredits = publishedResults.reduce((total, result) => {
    const course = courseByAssignment.get(result.classAssignmentId);
    return total + Number(course?.courseCredits || 0);
  }, 0);

  const qualifyingMarks = publishedResults.reduce((total, result) => {
    const course = courseByAssignment.get(result.classAssignmentId);

    return (
      total +
      Number(result.obtainedMarks || 0) *
        Number(course?.courseCredits || 0)
    );
  }, 0);

  const qualifying =
    qualifyingCredits > 0
      ? `${(qualifyingMarks / qualifyingCredits).toFixed(2)}%`
      : "—";

  const admissionYear = profile?.admissionYear || "—";

  const admissionYearCourse = courses.find((course) =>
    String(course.academicYearName || "").startsWith(
      String(admissionYear)
    )
  );

  const taggingSession = admissionYearCourse?.academicSession || "—";

  const exportExcel = () => {
    if (!profile) return;

    const rows = [
      ["STUDENT PERFORMANCE INDICES"],
      ["Student Name", profile.fullName || "—"],
      ["ERP ID", profile.sapId || "—"],
      ["Roll No", profile.rollNumber || "—"],
      ["Status", profile.status || "—"],
      ["Program", profile.programCode || profile.programName || "—"],
      ["Specialization", profile.specializationName || "—"],
      ["Tagging Year & Session", `${admissionYear} | ${taggingSession}`],
      ["Semester", profile.currentSemester || "—"],
      ["CGPA Till The Date", cgpa],
      ["Earned Credits", earnedCredits],
      ["Pending Credits", "—"],
      ["Qualifying", qualifying],
      [],
      [
        "Course Code",
        "Course Name",
        "Credits",
        "Obtained Marks",
        "Grade",
        "Grade Point",
        "Result Status",
      ],
      ...publishedResults.map((result) => {
        const course = courseByAssignment.get(result.classAssignmentId);

        return [
          result.courseCode || course?.courseCode || "",
          result.courseName || course?.courseName || "",
          course?.courseCredits || 0,
          result.obtainedMarks ?? "",
          result.grade || "",
          result.gradePoint ?? "",
          result.resultStatus || "",
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Student-Performance-Indices.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        Loading your performance indices...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
        <p>{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-3 rounded bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
        >
          TRY AGAIN
        </button>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 p-5 rounded-2xl border-2 border-red-500 font-sans">
      <div className="bg-gray-100 rounded-2xl overflow-hidden shadow-sm">
        <nav className="flex justify-between items-center bg-blue-900 text-white p-2">
          <div className="flex items-center gap-2">
            <p className="bg-blue-800 p-2 rounded-lg text-lg">🎓</p>
            <p className="font-bold text-sm tracking-wide uppercase">
              STUDENT PERFORMANCE <span className="font-normal">INDICES</span>
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <p className="bg-blue-800 px-3 py-1.5 rounded-xl font-mono">
              🗓️ {formattedDateTime}
            </p>
            <div className="bg-blue-950 rounded-lg border-1">
              <button
                type="button"
                onClick={exportExcel}
                className="hover:bg-blue-800 px-3 py-1.5 rounded transition font-bold"
              >
                EXCEL
              </button>
              |
              <button
                type="button"
                onClick={exportPDF}
                className="hover:bg-blue-800 px-3 py-1.5 rounded transition font-bold"
              >
                PDF
              </button>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="hover:bg-blue-800 px-3 py-1.5 rounded transition font-bold bg-blue-950"
            >
              REFRESH
            </button>
          </div>
        </nav>

        <div className="p-4 flex gap-4 items-stretch">
          <div className="border border-gray-200 rounded-lg p-5 w-[360px] bg-white shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-center font-bold text-lg text-slate-800 tracking-wide mb-3 uppercase">
                {profile?.fullName || "—"}
              </h3>
              <hr className="border-gray-100 mb-3" />

              <div className="flex gap-3 items-start mb-3">
                <img
                  src={profile?.profilePhotoPath || "photoes"}
                  alt="my photo"
                  className="w-16 h-20 object-cover rounded border border-gray-100"
                />
                <div className="flex-1 grid grid-cols-2 gap-x-2 gap-y-1">
                  <div>
                    <p className="text-[9px] font-bold text-gray-400 uppercase">
                      ERP ID
                    </p>
                    <p className="text-xs font-bold text-slate-700">
                      {profile?.sapId || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-gray-400 uppercase">
                      ROLL NO
                    </p>
                    <p className="text-xs font-bold text-slate-700">
                      {profile?.rollNumber || "—"}
                    </p>
                  </div>
                  <div className="col-span-2 mt-2">
                    <div className="inline-flex items-center gap-1 bg-green-50 border border-green-100 rounded px-2 py-0.5 text-[9px] font-bold text-green-700">
                      <span className="w-1 h-1 rounded-full bg-green-500"></span>
                      CATEGORY : NORMAL
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <hr className="border-gray-100 my-3" />
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-1 bg-green-50 border border-green-100 rounded px-4 py-1 text-[10px] font-bold text-green-700">
                  <span className="w-1 h-1 rounded-full bg-green-500"></span>
                  STATUS : {(profile?.status || "—").toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-white border border-gray-200 rounded-lg grid grid-rows-2 shadow-sm overflow-hidden">
            {/* Top Row: Info Headers */}
            <div className="grid grid-cols-4 border-b border-gray-200 divide-x divide-gray-200 p-3 bg-gray-50/50">
              <div className="px-2">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  PROGRAM
                </p>
                <p className="text-xs font-black text-slate-800 mt-1">
                  {profile?.programCode || profile?.programName || "—"}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  SPECIALIZATION
                </p>
                <p className="text-xs font-bold text-slate-800 mt-1">
                  {profile?.specializationName || "Not assigned"}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  TAGGING YEAR & SESSION
                </p>
                <p className="text-xs font-bold text-slate-800 mt-1">
                  {admissionYear} | {taggingSession}
                </p>
              </div>
              <div className="px-2 flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    SEMESTER/TRIMESTER
                  </p>
                </div>
                <div className="items-end gap-1 font-bold text-blue-900 text-sm">
                  <span>🎓</span>
                  <span>{profile?.currentSemester || "—"}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 divide-x divide-gray-200 bg-white">
              <div className="flex flex-col justify-center items-center p-3">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider text-center">
                  CGPA TILL THE DATE
                </p>
                <p className="text-2xl font-bold text-slate-800 mt-1">
                  {cgpa}
                </p>
              </div>
              <div className="flex flex-col justify-center items-center p-3">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider text-center">
                  EARNED CREDITS
                </p>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  {earnedCredits}
                </p>
              </div>
              <div className="flex flex-col justify-center items-center p-3">
                <p className="text-[9px] font-bold text-red-500 uppercase tracking-wider text-center">
                  *PENDING CREDITS
                </p>
                <p className="text-2xl font-bold text-slate-800 mt-1">—</p>
              </div>
              <div className="flex flex-col justify-center items-center p-3">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider text-center">
                  QUALIFYING
                </p>
                <p className="text-2xl font-bold text-slate-800 mt-1">
                  {qualifying}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 m-4 rounded-lg">
          <p>
            <span className="text-red-700 text-sm">* CREDIT INFO : </span>
            <span className="text-xs">
              Represents the shortfall between the total minimum
              credits required for graduation in a specific program and the
              credits successfully earned by the student.
            </span>
          </p>
          <p>
            <span className="text-red-700 text-sm">* NOTE : </span>
            <span className="text-xs">
              In addition to meeting the overall credit threshold, students
              must fulfill bucket-wise (category-specific) credit requirements
              to qualify for graduation.
            </span>
          </p>
        </div>
        <div></div>
      </div>
    </div>
  );
}

export default PerformanceIndices;


import { useEffect, useState } from "react";

const API_URL = "http://localhost:5122/api";

function StatCard({ top, big, small, icon, value }) {
  return (
    <div className="grid grid-cols-2">
      <p className="bg-red-800 text-white p-2 text-xs">
        {top}
        <span className="block">
          <span className="text-base">{big} </span>
          {small}
        </span>
      </p>

      <p className="bg-white p-4 text-center">
        <span className="text-3xl">{icon}</span> {value}
      </p>
    </div>
  );
}

function FacultyDashboard({ user, onSelectPage }) {
  const token = user?.token;

  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [teacherProfile, setTeacherProfile] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  const [notices, setNotices] = useState([]);
  const [noticeLoading, setNoticeLoading] = useState(true);
  const [noticeError, setNoticeError] = useState("");

  // Fetch teacher's assigned classes and students
  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        setDataLoading(true);
        setDataError("");

        if (!token) {
          throw new Error("Authentication token is missing.");
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [assignmentsResponse, studentsResponse] =
          await Promise.all([
            fetch(`${API_URL}/ClassAssignments/my`, { headers }),
            fetch(`${API_URL}/Students/my-classes`, { headers }),
          ]);

        if (!assignmentsResponse.ok) {
          throw new Error("Unable to load assigned classes.");
        }

        if (!studentsResponse.ok) {
          throw new Error("Unable to load assigned students.");
        }

        const assignmentsData = await assignmentsResponse.json();
        const studentsData = await studentsResponse.json();

        if (!cancelled) {
          setAssignments(assignmentsData);
          setStudents(studentsData);
        }
      } catch (error) {
        if (!cancelled) {
          setDataError(
            error.message || "Unable to load dashboard data."
          );
        }
      } finally {
        if (!cancelled) {
          setDataLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Fetch notices
  useEffect(() => {
    let cancelled = false;

    const fetchNotices = async () => {
      try {
        setNoticeLoading(true);
        setNoticeError("");

        if (!token) {
          throw new Error("Authentication token is missing.");
        }

        const response = await fetch(`${API_URL}/Notices`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load notices.");
        }

        const noticesData = await response.json();

        if (!cancelled) {
          const formattedNotices = noticesData.map((notice) => ({
            ...notice,
            date: notice.createdAt
              ? new Date(notice.createdAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "",
          }));

          setNotices(formattedNotices);
        }
      } catch (error) {
        if (!cancelled) {
          setNoticeError(error.message || "Unable to load notices.");
        }
      } finally {
        if (!cancelled) {
          setNoticeLoading(false);
        }
      }
    };

    fetchNotices();

    return () => {
      cancelled = true;
    };
  }, [token]);

    // Fetch logged-in teacher's profile
  useEffect(() => {
    let cancelled = false;

    const fetchTeacherProfile = async () => {
      try {
        if (!token || !user?.teacherId) return;

        const response = await fetch(
          `${API_URL}/Teachers/${user.teacherId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load teacher profile.");
        }

        const profile = await response.json();

        if (!cancelled) {
          setTeacherProfile(profile);
        }
      } catch (error) {
        console.error("Teacher profile error:", error);
      }
    };

    fetchTeacherProfile();

    return () => {
      cancelled = true;
    };
  }, [token, user?.teacherId]);

  const teacherName =
    assignments[0]?.teacherName || user?.name || "Faculty";

 const employeeId =
  teacherProfile?.employeeId ||
  assignments[0]?.employeeId ||
  user?.id ||
  "—";

const departmentName =
  teacherProfile?.departmentName ||
  assignments[0]?.departmentName ||
  "Not available";

  return (
    <div>
      <h1 className="text-center text-purple-900 mb-10 font-bold font-serif text-xl">
        FACULTY DASHBOARD
      </h1>

      <div className="grid grid-rows-[auto_minmax(0,1fr)] h-[calc(100vh-8rem)] min-h-[640px] bg-blue-100 gap-6 rounded-xl p-6 mx-15">

        {/* Upper section */}
        <div className="grid grid-cols-2 grid-rows-[auto] content-start gap-8 min-h-0">

          <div className="flex flex-col gap-6">

            <div className="grid grid-cols-2 gap-6 h-17">
              <StatCard
                top="Total"
                big="Assigned"
                small="Classes"
                icon="📚"
                value={dataLoading ? "..." : assignments.length}
              />

              <StatCard
                top="Total"
                big="Students"
                small="Assigned"
                icon="🎓"
                value={dataLoading ? "..." : students.length}
              />
            </div>

            <div className="grid grid-cols-2 gap-6 h-17">
              <StatCard
                top="Attendance"
                big="Pending"
                small="Today"
                icon="📝"
                value="—"
              />

              <StatCard
                top="Marks"
                big="Entry"
                small="Pending"
                icon="📊"
                value="—"
              />
            </div>

            <div className="bg-white p-3 rounded-lg">
              <p>Department</p>
              <p className="bg-blue-50 inline-block px-3 py-2">
                {departmentName}
              </p>
            </div>

          </div>

          {/* Teacher information */}
          <div className="bg-white flex flex-col justify-between p-8 rounded-lg min-h-0">

            <div className="flex flex-row space-x-4 items-center">
              <div className="h-24 w-24 rounded-full bg-blue-100 flex items-center justify-center text-4xl">
                👨‍🏫
              </div>

              <div className="flex flex-col items-start text-left space-y-2">
                <p className="text-xl font-bold">{teacherName}</p>
                <p className="text-sm">Faculty Member</p>
                <p className="text-sm">
                  Employee ID: {employeeId}
                </p>
                <p className="text-sm">
                  {departmentName}
                </p>
              </div>
            </div>

           <div className="flex flex-wrap justify-around gap-3 text-sm border-t pt-3">
  <div className="text-center">
    <p className="text-gray-500 text-xs">Designation</p>
    <p className="font-semibold text-blue-900">
      {teacherProfile?.designation || "Not specified"}
    </p>
  </div>

  <div className="text-center">
    <p className="text-gray-500 text-xs">Qualification</p>
    <p className="font-semibold text-blue-900">
      {teacherProfile?.qualification || "Not specified"}
    </p>
  </div>
</div>

          </div>
        </div>

        {/* Lower section */}
        <div className="grid grid-cols-2 gap-6 min-h-0">

          {/* Assigned classes */}
          <div className="bg-white flex flex-col p-6 gap-4 rounded-lg min-h-0">

            <p className="text-xs text-blue-900">
              <span className="text-3xl">🗓️</span> My Assigned Classes
            </p>

            <div className="flex flex-col gap-4 overflow-y-auto min-h-0 pr-1">

              {dataLoading ? (
                <p className="text-sm text-gray-500">
                  Loading assigned classes...
                </p>
              ) : dataError ? (
                <p className="text-sm text-red-600">
                  {dataError}
                </p>
              ) : assignments.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No classes have been assigned to you.
                </p>
              ) : (
                assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between bg-blue-50 border border-gray-200 rounded-lg px-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold">
                        {assignment.courseCode} · {assignment.courseName}
                      </p>

                      <p className="text-xs text-gray-600 mt-1">
                        Section: {assignment.sectionCode}
                      </p>

                      <p className="text-xs text-gray-600">
                        {assignment.academicTermName || "Term not specified"}
                      </p>
                    </div>

                    <button
                      onClick={() => onSelectPage("markAttendance")}
                      className="bg-blue-950 hover:bg-blue-800 text-white text-xs px-3 py-2 rounded"
                    >
                      Attendance
                    </button>
                  </div>
                ))
              )}

            </div>
          </div>

          {/* Notices */}
          <div className="bg-white flex flex-col p-6 gap-4 rounded-lg min-h-0">

            <p className="text-xs text-blue-900">
              <span className="text-3xl text-red-800">📢</span> Notices & Alerts
            </p>

            <div className="flex flex-col gap-4 overflow-y-auto min-h-0 pr-1">

              {noticeLoading ? (
                <p className="text-sm text-gray-500">
                  Loading notices...
                </p>
              ) : noticeError ? (
                <p className="text-sm text-red-600">
                  {noticeError}
                </p>
              ) : notices.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No notices available.
                </p>
              ) : (
                notices.map((notice) => (
                  <div
                    key={notice.id}
                    className="bg-blue-50 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <p className="font-semibold">{notice.title}</p>

                    <p className="text-xs text-gray-600 mt-1">
                      {notice.message}
                    </p>

                    <p className="text-xs text-gray-500 mt-2">
                      {notice.date}
                    </p>
                  </div>
                ))
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default FacultyDashboard;

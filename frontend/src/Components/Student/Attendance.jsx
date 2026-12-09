
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  UserX,
  Users2,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const API_BASE = "http://localhost:5122/api";

export default function Attendance({ user }) {
  const [attendanceData, setAttendanceData] = useState([]);
  const [selectedSem, setSelectedSem] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.token) {
      setError("Your login session is missing. Please log in again.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchAttendance = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE}/AttendanceRecords/my`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${user.token}`,
              Accept: "application/json",
            },
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            result.message || "Unable to load attendance records.",
          );
        }

        const result = await response.json();
        const records = result.attendance || [];

        setAttendanceData(records);

        const availableTerms = [
          ...new Set(
            records
              .map((item) => item.semester)
              .filter(Boolean),
          ),
        ];

        setSelectedSem((current) =>
          availableTerms.includes(current)
            ? current
            : availableTerms[0] || "",
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAttendance();

    return () => controller.abort();
  }, [user?.token]);

  const availableSemesters = useMemo(
    () => [
      ...new Set(
        attendanceData
          .map((item) => item.semester)
          .filter(Boolean),
      ),
    ],
    [attendanceData],
  );

  const filteredAttendance = useMemo(
    () =>
      attendanceData.filter(
        (item) => item.semester === selectedSem,
      ),
    [attendanceData, selectedSem],
  );

  const totalCourses = filteredAttendance.length;

  const totalClasses = filteredAttendance.reduce(
    (total, item) => total + (item.totalClasses || 0),
    0,
  );

  const totalPresentClasses = filteredAttendance.reduce(
    (total, item) => total + (item.presentClasses || 0),
    0,
  );

  const totalAbsentClasses = filteredAttendance.reduce(
    (total, item) => total + (item.absentClasses || 0),
    0,
  );

  const overallRate =
    totalClasses > 0
      ? ((totalPresentClasses / totalClasses) * 100).toFixed(1)
      : "0.0";

  const overallAttendanceData = [
    {
      name: "Present",
      value: totalPresentClasses,
      color: "#16a34a",
    },
    {
      name: "Absent",
      value: totalAbsentClasses,
      color: "#ea580c",
    },
  ];

  const kpiCards = [
    {
      label: "Enrolled Courses",
      value: String(totalCourses).padStart(2, "0"),
      bg: "bg-indigo-950",
      icon: <BookOpen className="text-indigo-950" />,
    },
    {
      label: "Total Classes",
      value: totalClasses,
      bg: "bg-teal-600",
      icon: <Users2 className="text-teal-600" />,
    },
    {
      label: "Present Classes",
      value: totalPresentClasses,
      bg: "bg-green-400",
      icon: <Users2 className="text-teal-600" />,
    },
    {
      label: "Absent Classes",
      value: totalAbsentClasses,
      bg: "bg-orange-600",
      icon: <UserX className="text-orange-600" />,
    },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen font-sans">
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {kpiCards.map((card, idx) => (
          <div
            key={idx}
            className={`${card.bg} text-white rounded-lg p-5 flex justify-between items-center shadow-sm`}
          >
            <div>
              <p className="text-sm opacity-90">{card.label}</p>
              <h2 className="text-2xl font-bold mt-1">
                {loading ? "..." : card.value}
              </h2>
            </div>

            <div className="bg-white p-3 rounded-lg">
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Course-Wise Attendance */}
        <div className="lg:col-span-7 bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4 gap-3">
            <div>
              <h3 className="font-semibold text-gray-800 text-lg">
                Course-Wise Attendance
              </h3>
              <p className="text-xs text-gray-500">
                Present vs. Absent percentage by subject
              </p>
            </div>

            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value)}
              disabled={loading || availableSemesters.length === 0}
              className="border border-gray-200 rounded-md px-3 py-1.5 text-sm text-gray-700 bg-gray-50 focus:outline-none disabled:opacity-50"
            >
              {availableSemesters.length === 0 ? (
                <option value="">No semesters</option>
              ) : (
                availableSemesters.map((semester) => (
                  <option key={semester} value={semester}>
                    {semester}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="h-[250px] overflow-y-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="text-sm text-white">
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3"
                  >
                    SNO
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3"
                  >
                    Course Name
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3"
                  >
                    Code
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3"
                  >
                    Today
                  </th>
                  <th
                    colSpan={3}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3 text-center"
                  >
                    Total
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-700 px-4 py-3"
                  >
                    Percent
                  </th>
                </tr>

                <tr className="text-sm text-white">
                  <th className="sticky top-11 z-20 bg-slate-700 px-4 py-1">
                    Classes
                  </th>
                  <th className="sticky top-11 z-20 bg-slate-700 px-4 py-1 text-green-400">
                    Present
                  </th>
                  <th className="sticky top-11 z-20 bg-slate-700 px-4 py-1 text-red-400">
                    Absent
                  </th>
                </tr>
              </thead>

              <tbody className="text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-10 text-gray-500"
                    >
                      Loading attendance records...
                    </td>
                  </tr>
                ) : filteredAttendance.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-10 text-gray-500"
                    >
                      No attendance records found for this semester.
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((atten, index) => {
                    const classes = atten.totalClasses || 0;
                    const present = atten.presentClasses || 0;
                    const absent = atten.absentClasses || 0;

                    const percent =
                      classes > 0
                        ? ((present / classes) * 100).toFixed(1)
                        : "0.0";

                    return (
                      <tr
                        key={atten.classAssignmentId}
                        className="hover:bg-slate-50"
                      >
                        <td className="border-b px-4 py-3">
                          {index + 1}
                        </td>

                        <td className="border-b px-4 py-3 font-medium">
                          {atten.courseName}
                        </td>

                        <td className="border-b px-4 py-3">
                          {atten.courseCode}
                        </td>

                        <td className="border-b px-4 py-3">
                          {atten.todayStatus === true ? (
                            <span className="text-green-600 font-medium">
                              Present
                            </span>
                          ) : atten.todayStatus === false ? (
                            <span className="text-red-600 font-medium">
                              Absent
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        <td className="border-b px-4 py-3">
                          {classes}
                        </td>

                        <td className="border-b px-4 py-3">
                          {present}
                        </td>

                        <td className="border-b px-4 py-3">
                          {absent}
                        </td>

                        <td
                          className={`border-b px-4 py-3 font-semibold ${
                            Number(percent) < 75
                              ? "text-red-600"
                              : "text-slate-800"
                          }`}
                        >
                          {percent}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Overall Attendance */}
        <div className="lg:col-span-5 bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-gray-800 text-lg">
              Overall Attendance
            </h3>
            <p className="text-xs text-gray-500">
              Attendance status distribution for the selected semester
            </p>
          </div>

          <div className="h-72 relative">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-6">
              <span className="text-3xl font-bold text-gray-800">
                {loading ? "..." : `${overallRate}%`}
              </span>
              <span className="text-xs text-gray-500">
                Total Present
              </span>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overallAttendanceData}
                  innerRadius={70}
                  outerRadius={105}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {overallAttendanceData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value, name) => [
                    totalClasses > 0
                      ? `${((Number(value) / totalClasses) * 100).toFixed(1)}%`
                      : "0.0%",
                    name,
                  ]}
                />

                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

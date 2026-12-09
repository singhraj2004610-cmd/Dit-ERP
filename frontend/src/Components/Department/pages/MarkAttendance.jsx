
import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "http://localhost:5122/api";

function MarkAttendance({ user }) {
  const token = user?.token;

  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [period, setPeriod] = useState("09:00 - 09:50");

  const [session, setSession] = useState(null);
  const [attendance, setAttendance] = useState({});
  const [saved, setSaved] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedAssignment = assignments.find(
    (a) => String(a.id) === String(selectedAssignmentId)
  );

  const request = useCallback(
    async (url, options = {}) => {
      const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });

      if (!response.ok) {
        let message = "Something went wrong.";

        try {
          const result = await response.json();
          message = result.message || result.title || message;
        } catch {
          // Keep default message.
        }

        throw new Error(message);
      }

      if (response.status === 204) return null;

      return response.json();
    },
    [token]
  );

  // Load assigned classes and eligible students.
  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        setLoading(true);
        setError("");

        if (!token) {
          throw new Error("Authentication token is missing.");
        }

        const [assignmentData, studentData] = await Promise.all([
          request("/ClassAssignments/my"),
          request("/Students/my-classes"),
        ]);

        if (cancelled) return;

        setAssignments(assignmentData);
        setStudents(studentData);

        if (assignmentData.length > 0) {
          setSelectedAssignmentId(String(assignmentData[0].id));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load attendance data.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [token, request]);

  const classStudents = useMemo(() => {
    if (!selectedAssignment) return [];

    return students
      .filter(
        (student) =>
          student.sectionId === selectedAssignment.sectionId
      )
      .sort((a, b) =>
        String(a.rollNumber).localeCompare(String(b.rollNumber))
      );
  }, [students, selectedAssignment]);

  // Find an existing session and load its saved attendance.
  useEffect(() => {
    let cancelled = false;

    async function loadAttendance() {
      if (!selectedAssignmentId || !selectedAssignment) return;

      try {
        setError("");
        setSuccess("");
        setSaved(false);
        setSession(null);

        const sessions = await request(
          `/AttendanceSessions/assignment/${selectedAssignmentId}`
        );

        if (cancelled) return;

        const existingSession = sessions.find(
          (item) =>
            item.attendanceDate === date &&
            item.period === period.trim()
        );

        if (!existingSession) {
          setAttendance(
            Object.fromEntries(
              classStudents.map((student) => [student.id, true])
            )
          );
          return;
        }

        const eligibleStudents = await request(
          `/AttendanceRecords/session/${existingSession.id}/students`
        );

        if (cancelled) return;

        setSession(existingSession);

        setAttendance(
          Object.fromEntries(
            eligibleStudents.map((student) => [
              student.id,
              student.isPresent ?? true,
            ])
          )
        );

        if (eligibleStudents.some((student) => student.attendanceRecordId)) {
          setSaved(true);
          setSuccess("Previously saved attendance loaded.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load attendance.");
        }
      }
    }

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [
    selectedAssignmentId,
    selectedAssignment,
    date,
    period,
    classStudents,
    request,
  ]);

  const isPresent = (studentId) =>
    attendance[studentId] ?? true;

  const toggle = (studentId) => {
    setSaved(false);
    setSuccess("");

    setAttendance((previous) => ({
      ...previous,
      [studentId]: !isPresent(studentId),
    }));
  };

  const markAll = (value) => {
    setSaved(false);
    setSuccess("");

    setAttendance(
      Object.fromEntries(
        classStudents.map((student) => [student.id, value])
      )
    );
  };

  const presentCount = classStudents.filter((student) =>
    isPresent(student.id)
  ).length;

  const handleSave = async () => {
    try {
      if (!selectedAssignment) {
        throw new Error("Please select a class.");
      }

      if (!classStudents.length) {
        throw new Error("No active students found in this section.");
      }

      if (!period.trim()) {
        throw new Error("Please enter the class period.");
      }

      setSaving(true);
      setError("");
      setSuccess("");

      let currentSession = session;

      // Create a session if one does not already exist.
      if (!currentSession) {
        currentSession = await request("/AttendanceSessions", {
          method: "POST",
          body: JSON.stringify({
            classAssignmentId: selectedAssignment.id,
            attendanceDate: date,
            period: period.trim(),
          }),
        });

        setSession(currentSession);
      }

      const existingStudents = await request(
        `/AttendanceRecords/session/${currentSession.id}/students`
      );

      const recordsToCreate = [];
      const recordsToUpdate = [];

      for (const student of classStudents) {
        const existing = existingStudents.find(
          (item) => item.id === student.id
        );

        const isStudentPresent = isPresent(student.id);

        if (existing?.attendanceRecordId) {
          recordsToUpdate.push({
            id: existing.attendanceRecordId,
            isPresent: isStudentPresent,
          });
        } else {
          recordsToCreate.push({
            studentId: student.id,
            isPresent: isStudentPresent,
          });
        }
      }

      // Save new records.
      if (recordsToCreate.length > 0) {
        await request(
          `/AttendanceRecords/session/${currentSession.id}`,
          {
            method: "POST",
            body: JSON.stringify({ records: recordsToCreate }),
          }
        );
      }

      // Update records that already exist.
      for (const record of recordsToUpdate) {
        await request(`/AttendanceRecords/${record.id}`, {
          method: "PUT",
          body: JSON.stringify(record.isPresent),
        });
      }

      setSaved(true);
      setSuccess("Attendance saved successfully.");

    } catch (err) {
      setError(err.message || "Unable to save attendance.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        Loading attendance data...
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-center text-purple-900 mb-6 font-bold font-serif text-xl">
        MARK ATTENDANCE
      </h1>

      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-4 text-sm">
          {success}
        </div>
      )}

      {assignments.length === 0 ? (
        <div className="bg-white rounded-lg p-6 text-center text-gray-600">
          No classes have been assigned to you.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <select
              value={selectedAssignmentId}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              className="border border-gray-300 rounded-lg p-2 bg-white"
            >
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.courseCode} - {assignment.courseName} (
                  {assignment.sectionCode})
                </option>
              ))}
            </select>

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border border-gray-300 rounded-lg p-2 bg-white"
            />

            <input
              type="text"
              value={period}
              maxLength={30}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="e.g. 09:00 - 09:50"
              className="border border-gray-300 rounded-lg p-2 bg-white"
            />

            <button
              onClick={() => markAll(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm"
            >
              All Present
            </button>

            <button
              onClick={() => markAll(false)}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm"
            >
              All Absent
            </button>
          </div>

          {selectedAssignment && (
            <p className="text-sm text-gray-600 mb-3">
              {selectedAssignment.academicTermName || "Academic term not specified"}
              {" · "}
              {selectedAssignment.sectionCode}
            </p>
          )}

          <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="w-full text-sm text-left">
              <thead className="bg-red-800 text-white">
                <tr>
                  <th className="px-3 py-2">Roll No</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2 text-center">Status</th>
                </tr>
              </thead>

              <tbody>
                {classStudents.map((student) => (
                  <tr key={student.id} className="border-b">
                    <td className="px-3 py-2">
                      {student.rollNumber}
                    </td>

                    <td className="px-3 py-2">
                      {student.fullName}
                    </td>

                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => toggle(student.id)}
                        className={`px-4 py-1 rounded text-white text-xs font-bold ${
                          isPresent(student.id)
                            ? "bg-green-600"
                            : "bg-red-600"
                        }`}
                      >
                        {isPresent(student.id) ? "Present" : "Absent"}
                      </button>
                    </td>
                  </tr>
                ))}

                {classStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan="3"
                      className="text-center py-6 text-gray-500"
                    >
                      No active students found in this section.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-4">
            <p className="text-sm">
              Present: {presentCount} / {classStudents.length}
            </p>

            <p className="text-sm">
              Absent: {classStudents.length - presentCount}
            </p>

            <button
              onClick={handleSave}
              disabled={saving || classStudents.length === 0}
              className="bg-blue-950 hover:bg-blue-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg"
            >
              {saving ? "Saving..." : "Save Attendance"}
            </button>

            {saved && (
              <span className="text-green-700 text-sm font-semibold">
                Saved for {date} ✓
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default MarkAttendance;

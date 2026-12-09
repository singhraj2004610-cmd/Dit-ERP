import { useEffect, useMemo, useState } from "react";
import Table from "./Table";

const API_URL = "http://localhost:5122/api";

function MyClasses({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchMyClasses = async () => {
      try {
        if (!user?.token) {
          throw new Error("Authentication token is missing.");
        }

        setLoading(true);
        setError("");

        const headers = {
          Authorization: `Bearer ${user.token}`,
        };

        const [assignmentsResponse, studentsResponse] =
          await Promise.all([
            fetch(`${API_URL}/ClassAssignments/my`, { headers }),
            fetch(`${API_URL}/Students/my-classes`, { headers }),
          ]);

        if (!assignmentsResponse.ok) {
          throw new Error("Unable to load your assigned courses.");
        }

        if (!studentsResponse.ok) {
          throw new Error("Unable to load your assigned students.");
        }

        const assignmentsData = await assignmentsResponse.json();
        const studentsData = await studentsResponse.json();

        if (!cancelled) {
          setAssignments(assignmentsData);
          setStudents(studentsData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load your classes.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMyClasses();

    return () => {
      cancelled = true;
    };
  }, [user?.token]);

  const studentCounts = useMemo(() => {
    return students.reduce((counts, student) => {
      const sectionId = student.sectionId;

      counts[sectionId] = (counts[sectionId] || 0) + 1;

      return counts;
    }, {});
  }, [students]);

  return (
    <Table
      title="MY COURSES"
      columns={[
        "S.No",
        "Course Code",
        "Course Name",
        "Section",
        "Semester",
        "Credits",
        "Students",
      ]}
    >
      {loading ? (
        <tr>
          <td colSpan={7} className="px-3 py-8 text-center text-gray-500">
            Loading your assigned courses...
          </td>
        </tr>
      ) : error ? (
        <tr>
          <td colSpan={7} className="px-3 py-8 text-center text-red-600">
            {error}
          </td>
        </tr>
      ) : assignments.length === 0 ? (
        <tr>
          <td colSpan={7} className="px-3 py-8 text-center text-gray-500">
            No courses have been assigned to you.
          </td>
        </tr>
      ) : (
        assignments.map((assignment, index) => (
          <tr key={assignment.id} className="border-b hover:bg-gray-50">
            <td className="px-3 py-2">{index + 1}</td>

            <td className="px-3 py-2">
              {assignment.courseCode}
            </td>

            <td className="px-3 py-2">
              {assignment.courseName}
            </td>

            <td className="px-3 py-2">
              {assignment.sectionCode}
            </td>

            <td className="px-3 py-2">
              {assignment.academicTermName || "—"}
            </td>

            <td className="px-3 py-2">—</td>

            <td className="px-3 py-2">
              {studentCounts[assignment.sectionId] || 0}
            </td>
          </tr>
        ))
      )}
    </Table>
  );
}

export default MyClasses;
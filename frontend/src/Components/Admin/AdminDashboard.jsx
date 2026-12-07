
import { useEffect, useState } from "react";
import TopHeader from "../Common/mainDashboard";
import DeptDropDown from "../Department/Dropdowns/DeptDropDown";
import AdminHome from "./AdminHome";
import ManageStudents from "./pages/ManageStudents";
import ManageFaculty from "./pages/ManageFaculty";
import CreateUsers from "./pages/CreateUsers";
import AdminNotices from "./pages/AdminNotices";
import ManageDepartments from "./pages/ManageDepartments";
import ManageSections from "./pages/ManageSections";

const pageLabels = {
  dashboard: "Admin Dashboard",
  manageStudents: "Manage Students",
  manageFaculty: "Manage Faculty",
  createUsers: "Create Users",
  manageDepartments: "Department Management",
  manageSections: "Section Management",
  adminNotices: "Notices",
};

const menus = [
  {
    title: "Students",
    subtitle: "Student Records",
    items: [{ label: "Manage Students", page: "manageStudents" }],
  },
  {
    title: "Faculty",
    subtitle: "Faculty Records",
    items: [{ label: "Manage Faculty", page: "manageFaculty" }],
  },
  {
    title: "User Accounts",
    subtitle: "Create & Import",
    items: [{ label: "Create Users", page: "createUsers" }],
  },
  {
    title: "Academics",
    subtitle: "Departments & Sections",
    items: [
      { label: "Manage Departments", page: "manageDepartments" },
      { label: "Manage Sections", page: "manageSections" },
    ],
  },
  {
    title: "Announcements",
    subtitle: "Notices",
    items: [{ label: "Notices", page: "adminNotices" }],
  },
];

function AdminDashboard({ user, onLogout }) {
  // Students
  const [students, setStudents] = useState([]);
  const [studentLoading, setStudentLoading] = useState(true);
  const [studentError, setStudentError] = useState("");

  // Sections
  const [allSections, setAllSections] = useState([]);
  const [sections, setSections] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [sectionLoading, setSectionLoading] = useState(true);
  const [sectionError, setSectionError] = useState("");

  // Faculty
  const [faculty, setFaculty] = useState([]);
  const [facultyLoading, setFacultyLoading] = useState(true);
  const [facultyError, setFacultyError] = useState("");

  // Departments
  const [allDepartments, setAllDepartments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentLoading, setDepartmentLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState("");

  // Notices
  const [notices, setNotices] = useState([]);
  const [noticeLoading, setNoticeLoading] = useState(true);
  const [noticeError, setNoticeError] = useState("");

  // Fetch students and sections
  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const headers = {
          Authorization: `Bearer ${user.token}`,
        };

        const [studentsResponse, sectionsResponse] = await Promise.all([
          fetch("http://localhost:5122/api/Students", { headers }),
          fetch("http://localhost:5122/api/Sections", { headers }),
        ]);

        if (!studentsResponse.ok) {
          throw new Error(
            `Failed to fetch students. Status: ${studentsResponse.status}`,
          );
        }

        if (!sectionsResponse.ok) {
          throw new Error(
            `Failed to fetch sections. Status: ${sectionsResponse.status}`,
          );
        }

        const studentsData = await studentsResponse.json();
        const sectionsData = await sectionsResponse.json();

        // Preserve all sections for Section Management.
        setAllSections(sectionsData);

        // Map students to frontend format.
       setStudents(
  studentsData.map((s) => ({
    id: s.id,
    sapId: s.sapId ?? "",
    rollNumber: s.rollNumber ?? "",
    fullName: s.fullName ?? "",
    cemail: s.email ?? "",
    personalEmail: s.personalEmail ?? "",
    section: s.sectionCode ?? "",
    sectionId: s.sectionId,
    status: s.status ?? "Active",
    department: "",
  })),
);

        // Only active sections are used in existing dropdowns.
        const activeSections = sectionsData.filter(
          (section) => section.isActive,
        );

        setSections(activeSections.map((section) => section.code));

        setSectionOptions(
          activeSections.map((section) => ({
            id: section.id,
            code: section.code,
          })),
        );

        setStudentError("");
        setSectionError("");
      } catch (error) {
        console.error("Student and section loading error:", error);

        setStudentError(error.message || "Unable to load students.");
        setSectionError(error.message || "Unable to load sections.");
      } finally {
        setStudentLoading(false);
        setSectionLoading(false);
      }
    };

    fetchStudentData();
  }, [user?.token]);

  // Fetch faculty
  useEffect(() => {
    const fetchFaculty = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Teachers", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch faculty. Status: ${response.status}`,
          );
        }

        const facultyData = await response.json();

        setFaculty(
          facultyData.map((t) => ({
            id: t.id,
            employeeId: t.employeeId ?? "",
            fullName: t.fullName ?? "",
            designation: t.designation ?? "",
            departmentId: t.departmentId,
            department: t.departmentName ?? "",
            departmentName: t.departmentName ?? "",
            phone: t.phone ?? "",
            personalEmail: t.personalEmail ?? "",
            email: t.email ?? "",
            cemail: t.email ?? "",
            isActive: t.isActive,
          })),
        );

        setFacultyError("");
      } catch (error) {
        console.error("Faculty data loading error:", error);
        setFacultyError(error.message || "Unable to load faculty.");
      } finally {
        setFacultyLoading(false);
      }
    };

    fetchFaculty();
  }, [user?.token]);

  // Fetch departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Departments", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch departments. Status: ${response.status}`,
          );
        }

        const departmentsData = await response.json();

        // Preserve all departments for Department Management.
        setAllDepartments(departmentsData);

        setDepartmentError("");
      } catch (error) {
        console.error("Department data loading error:", error);
        setDepartmentError(error.message || "Unable to load departments.");
      } finally {
        setDepartmentLoading(false);
      }
    };

    fetchDepartments();
  }, [user?.token]);

 useEffect(() => {
  setDepartments(
    allDepartments
      .filter((department) => department.isActive)
      .map((department) => ({
        id: department.departmentId,
        name: department.departmentName,
        code: department.departmentCode,

        // Backend-compatible property names
        departmentId: department.departmentId,
        departmentName: department.departmentName,
        departmentCode: department.departmentCode,
      })),
  );
}, [allDepartments]);

  // Fetch notices
  useEffect(() => {
    const fetchNotices = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Notices", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch notices. Status: ${response.status}`,
          );
        }

        const noticesData = await response.json();

        setNotices(
          noticesData.map((notice) => ({
            ...notice,
            audience:
              notice.targetAudience === "Teachers"
                ? "Faculty"
                : notice.targetAudience === "Both"
                  ? "All"
                  : "Students",

            date: notice.createdAt
              ? new Date(notice.createdAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "",
          })),
        );

        setNoticeError("");
      } catch (error) {
        console.error("Notice loading error:", error);
        setNoticeError(error.message || "Unable to load notices.");
      } finally {
        setNoticeLoading(false);
      }
    };

    fetchNotices();
  }, [user?.token]);

  return (
    <TopHeader
      user={user}
      onLogout={onLogout}
      pageLabels={pageLabels}
      renderSidebar={({
        onSelectPage,
        openDropdown,
        onToggle,
        searchQuery,
      }) => (
        <>
          {menus.map((m, i) => (
            <DeptDropDown
              key={m.title}
              title={m.title}
              subtitle={m.subtitle}
              items={m.items}
              onSelectPage={onSelectPage}
              isOpen={openDropdown === i + 1}
              onToggle={() => onToggle(i + 1)}
              searchQuery={searchQuery}
            />
          ))}
        </>
      )}
      renderPage={(activePage, onSelectPage) => {
        switch (activePage) {
          case "dashboard":
            return (
              <AdminHome
                students={students}
                faculty={faculty}
                notices={notices}
                onSelectPage={onSelectPage}
              />
            );

          case "manageStudents":
            return (
              <ManageStudents
                user={user}
                students={students}
                setStudents={setStudents}
                sections={sectionOptions}
                loading={studentLoading}
                error={studentError}
              />
            );

          case "manageFaculty":
            return (
              <ManageFaculty
                user={user}
                faculty={faculty}
                setFaculty={setFaculty}
                departments={departments}
                loading={facultyLoading}
                error={facultyError}
              />
            );

          case "createUsers":
            return (
              <CreateUsers
                user={user}
                students={students}
                setStudents={setStudents}
                faculty={faculty}
                setFaculty={setFaculty}
                sections={sectionOptions}
                departments={departments}
                loading={studentLoading || facultyLoading}
                sectionLoading={sectionLoading}
                departmentLoading={departmentLoading}
                departmentError={departmentError}
              />
            );

          case "manageDepartments":
            return (
              <ManageDepartments
                user={user}
                departments={allDepartments}
                setDepartments={setAllDepartments}
                faculty={faculty}
                loading={departmentLoading}
                error={departmentError}
              />
            );

          case "manageSections":
            return (
              <ManageSections
                user={user}
                sections={allSections}
                setSections={setAllSections}
                loading={sectionLoading}
                error={sectionError}
              />
            );

          case "adminNotices":
            return (
              <AdminNotices
                notices={notices}
                setNotices={setNotices}
                user={user}
                loading={noticeLoading}
                error={noticeError}
              />
            );

          default:
            return null;
        }
      }}
    />
  );
}

export default AdminDashboard;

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
import ManagePrograms from "./pages/ManagePrograms";
import ManageSpecializations from "./pages/ManageSpecializations";
import ManageCurricula from "./pages/ManageCurricula";
import ManageCourses from "./pages/ManageCourses";
import ManageCurriculumCourses from "./pages/ManageCurriculumCourses";
import ManageAdmissionBatches from "./pages/ManageAdmissionBatches";
import ManageAcademicYears from "./pages/ManageAcademicYears";
import ManageAcademicTerms from "./pages/ManageAcademicTerms";
import ManageClassAssignments from "./pages/ManageClassAssignments";
import ManageAssessmentSchemes from "./pages/ManageAssessmentSchemes";
import ManageAssessments from "./pages/ManageAssessments";
import ManageStudentEnrollments from "./pages/ManageStudentEnrollments";
import ManagePasswords from "./pages/ManagePasswords";

const pageLabels = {
  dashboard: "Admin Dashboard",
  manageStudents: "Manage Students",
  manageFaculty: "Manage Faculty",
  createUsers: "Create Users",
  manageDepartments: "Department Management",
  manageSections: "Section Management",
  adminNotices: "Notices",
  managePrograms: "Program Management",
  manageSpecializations: "Specialization Management",
  manageCurricula: "Curriculum Management",
  manageCourses: "Course Management",
  manageCurriculumCourses: "Curriculum Course Assignment",
  manageCourses: "Course Management",
  manageAdmissionBatches: "Admission Batch Management",
  manageAcademicYears: "Academic Year Management",
  manageAcademicTerms: "Academic Term Management",
  manageCurricula: "Curriculum Management",
  manageClassAssignments: "Class Assignment Management",
  manageAssessmentSchemes: "Assessment Scheme Management",
  manageAssessments: "Assessment Management",
  manageStudentEnrollments: "Student Course Enrollment",
  managePasswords: "Manage Passwords",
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
   items: [
  { label: "Create Users", page: "createUsers" },
  { label: "Manage Passwords", page: "managePasswords" },
],
  },
  {
    title: "Academics",
    subtitle: "Academic Structure",
    items: [
      { label: "Manage Departments", page: "manageDepartments" },
      { label: "Manage Sections", page: "manageSections" },
      { label: "Manage Programs", page: "managePrograms" },
      { label: "Manage Specializations", page: "manageSpecializations" },
      { label: "Manage Curricula", page: "manageCurricula" },
      { label: "Manage Admission Batches", page: "manageAdmissionBatches" },
      { label: "Manage Academic Years", page: "manageAcademicYears" },
      { label: "Manage Academic Terms", page: "manageAcademicTerms" },
      { label: "Manage Class Assignments", page: "manageClassAssignments" },
      { label: "Assessment Schemes", page: "manageAssessmentSchemes" },
      { label: "Manage Assessments", page: "manageAssessments" },
      { label: "Student Course Enrollment", page: "manageStudentEnrollments" },
      { label: "Manage Courses", page: "manageCourses" },
      {
        label: "Curriculum Course Assignment",
        page: "manageCurriculumCourses",
      },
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
  // Programs
  const [programs, setPrograms] = useState([]);
  const [programLoading, setProgramLoading] = useState(true);
  const [programError, setProgramError] = useState("");

  // Specializations
  const [specializations, setSpecializations] = useState([]);
  const [specializationLoading, setSpecializationLoading] = useState(true);
  const [specializationError, setSpecializationError] = useState("");

  // Curricula
  const [curricula, setCurricula] = useState([]);
  const [curriculumLoading, setCurriculumLoading] = useState(true);
  const [curriculumError, setCurriculumError] = useState("");

  // Courses
  const [courses, setCourses] = useState([]);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");

  // Admission Batches
  const [admissionBatches, setAdmissionBatches] = useState([]);
  const [admissionBatchLoading, setAdmissionBatchLoading] = useState(true);
  const [admissionBatchError, setAdmissionBatchError] = useState("");

  // Academic Years
  const [academicYears, setAcademicYears] = useState([]);
  const [academicYearLoading, setAcademicYearLoading] = useState(true);
  const [academicYearError, setAcademicYearError] = useState("");

  // Academic Terms
  const [academicTerms, setAcademicTerms] = useState([]);
  const [academicTermLoading, setAcademicTermLoading] = useState(true);
  const [academicTermError, setAcademicTermError] = useState("");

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
    admissionNumber: s.admissionNumber ?? "",
    rollNumber: s.rollNumber ?? "",
    fullName: s.fullName ?? "",
    fatherName: s.fatherName ?? "",
    dateOfBirth: s.dateOfBirth ?? "",
    gender: s.gender ?? "",
    cemail: s.email ?? "",
    email: s.email ?? "",
    personalEmail: s.personalEmail ?? "",
    mobileNumber: s.mobileNumber ?? "",
    permanentAddress: s.permanentAddress ?? "",
    admissionDate: s.admissionDate ?? "",
    admissionBatchId: s.admissionBatchId ?? "",
    admissionBatchName: s.admissionBatchName ?? "",
    currentSemester: s.currentSemester ?? 1,
specializationId: s.specializationId ?? null,
specializationCode: s.specializationCode ?? "",
specializationName: s.specializationName ?? "",
    section: s.sectionCode ?? "",
    sectionId: s.sectionId,
    previousQualification: s.previousQualification ?? "",
    previousInstitution: s.previousInstitution ?? "",
    previousBoardUniversity: s.previousBoardUniversity ?? "",
    previousEducationScore: s.previousEducationScore ?? null,
    previousEducationScoreType: s.previousEducationScoreType ?? "",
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
            departmentId: section.departmentId,
            departmentName: section.departmentName,
            isActive: section.isActive,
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

    // Additional faculty profile details
    dateOfBirth: t.dateOfBirth
      ? t.dateOfBirth.split("T")[0]
      : "",
    gender: t.gender ?? "",
    permanentAddress: t.permanentAddress ?? "",
    qualification: t.qualification ?? "",
    specialization: t.specialization ?? "",
    joiningDate: t.joiningDate
      ? t.joiningDate.split("T")[0]
      : "",
    profilePhotoPath: t.profilePhotoPath ?? "",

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

  // Fetch programs
  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Programs", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch programs. Status: ${response.status}`,
          );
        }

        const programsData = await response.json();
        console.log("Programs API response:", programsData);

        setPrograms(programsData);
        setProgramError("");
      } catch (error) {
        console.error("Program loading error:", error);
        setProgramError(error.message || "Unable to load programs.");
        console.log("Program loading error:", error);
      } finally {
        setProgramLoading(false);
      }
    };

    fetchPrograms();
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

  // Fetch specializations
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/Specializations",
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch specializations. Status: ${response.status}`,
          );
        }

        const specializationsData = await response.json();

        setSpecializations(specializationsData);
        setSpecializationError("");
      } catch (error) {
        console.error("Specialization loading error:", error);
        setSpecializationError(
          error.message || "Unable to load specializations.",
        );
      } finally {
        setSpecializationLoading(false);
      }
    };

    fetchSpecializations();
  }, [user?.token]);

  // Fetch curricula
  useEffect(() => {
    const fetchCurricula = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Curricula", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch curricula. Status: ${response.status}`,
          );
        }

        const curriculaData = await response.json();

        setCurricula(curriculaData);
        setCurriculumError("");
      } catch (error) {
        console.error("Curriculum loading error:", error);
        setCurriculumError(error.message || "Unable to load curricula.");
      } finally {
        setCurriculumLoading(false);
      }
    };

    fetchCurricula();
  }, [user?.token]);

  // Fetch courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch("http://localhost:5122/api/Courses", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch courses. Status: ${response.status}`,
          );
        }

        const coursesData = await response.json();

        setCourses(coursesData);
        setCourseError("");
      } catch (error) {
        console.error("Course loading error:", error);
        setCourseError(error.message || "Unable to load courses.");
      } finally {
        setCourseLoading(false);
      }
    };

    fetchCourses();
  }, [user?.token]);

  // Fetch admission batches
  useEffect(() => {
    const fetchAdmissionBatches = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/AdmissionBatches",
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch admission batches. Status: ${response.status}`,
          );
        }

        const batchesData = await response.json();

        setAdmissionBatches(batchesData);
        setAdmissionBatchError("");
      } catch (error) {
        console.error("Admission batch loading error:", error);
        setAdmissionBatchError(
          error.message || "Unable to load admission batches.",
        );
      } finally {
        setAdmissionBatchLoading(false);
      }
    };

    fetchAdmissionBatches();
  }, [user?.token]);

  // Fetch academic years
  useEffect(() => {
    const fetchAcademicYears = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/AcademicYears",
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch academic years. Status: ${response.status}`,
          );
        }

        const academicYearsData = await response.json();

        setAcademicYears(academicYearsData);
        setAcademicYearError("");
      } catch (error) {
        console.error("Academic year loading error:", error);
        setAcademicYearError(error.message || "Unable to load academic years.");
      } finally {
        setAcademicYearLoading(false);
      }
    };

    fetchAcademicYears();
  }, [user?.token]);

  // Fetch academic terms
  useEffect(() => {
    const fetchAcademicTerms = async () => {
      try {
        if (!user?.token) {
          throw new Error("Admin authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/AcademicTerms",
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch academic terms. Status: ${response.status}`,
          );
        }

        const termsData = await response.json();

        setAcademicTerms(termsData);
        setAcademicTermError("");
      } catch (error) {
        console.error("Academic term loading error:", error);
        setAcademicTermError(error.message || "Unable to load academic terms.");
      } finally {
        setAcademicTermLoading(false);
      }
    };

    fetchAcademicTerms();
  }, [user?.token]);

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
      programs={programs}
      specializations={specializations}
      admissionBatches={admissionBatches}
      admissionBatchLoading={admissionBatchLoading}
      admissionBatchError={admissionBatchError}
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
                programs={programs}
                admissionBatches={admissionBatches}
                admissionBatchLoading={admissionBatchLoading}
                admissionBatchError={admissionBatchError}
                loading={studentLoading || facultyLoading}
                sectionLoading={sectionLoading}
                departmentLoading={departmentLoading}
                departmentError={departmentError}
              />
            );

            case "managePasswords":
  return <ManagePasswords user={user} />;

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

          case "manageSpecializations":
            return (
              <ManageSpecializations
                user={user}
                programs={programs}
                specializations={specializations}
                setSpecializations={setSpecializations}
                loading={specializationLoading}
                error={specializationError}
              />
            );

          case "managePrograms":
            return (
              <ManagePrograms
                user={user}
                programs={programs}
                setPrograms={setPrograms}
                departments={departments}
                loading={programLoading}
                error={programError}
              />
            );

          case "manageCurricula":
            return (
              <ManageCurricula
                user={user}
                curricula={curricula}
                setCurricula={setCurricula}
                programs={programs}
                loading={curriculumLoading}
                error={curriculumError}
              />
            );

          case "manageCourses":
            return (
              <ManageCourses
                user={user}
                courses={courses}
                setCourses={setCourses}
                departments={departments}
                loading={courseLoading}
                error={courseError}
              />
            );

          case "manageCurriculumCourses":
            return (
              <ManageCurriculumCourses
                user={user}
                curricula={curricula}
                courses={courses}
              />
            );

          case "manageAdmissionBatches":
            return (
              <ManageAdmissionBatches
                user={user}
                batches={admissionBatches}
                setBatches={setAdmissionBatches}
                programs={programs}
                curricula={curricula}
                loading={admissionBatchLoading}
                error={admissionBatchError}
              />
            );

          case "manageAcademicYears":
            return (
              <ManageAcademicYears
                user={user}
                academicYears={academicYears}
                setAcademicYears={setAcademicYears}
                loading={academicYearLoading}
                error={academicYearError}
              />
            );

          case "manageAcademicTerms":
            return (
              <ManageAcademicTerms
                user={user}
                academicTerms={academicTerms}
                setAcademicTerms={setAcademicTerms}
                academicYears={academicYears}
                loading={academicTermLoading}
                error={academicTermError}
              />
            );

          case "manageClassAssignments":
            return (
              <ManageClassAssignments
                user={user}
                faculty={faculty}
                courses={courses}
                sections={allSections}
                academicTerms={academicTerms}
              />
            );

          case "manageAssessmentSchemes":
            return (
              <ManageAssessmentSchemes
                user={user}
                courses={courses}
                academicTerms={academicTerms}
              />
            );

          case "manageStudentEnrollments":
            return <ManageStudentEnrollments user={user} />;
          case "manageAssessments":
            return <ManageAssessments user={user} />;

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

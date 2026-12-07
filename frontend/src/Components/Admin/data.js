// Temporary hardcoded admin data (replace with .NET API calls later).
// Field names match the backend models (Student, Teacher) so the swap is easy.

export const sections = ["A", "B", "C", "D", "E"];

export const departments = [
  "Computer Science and Engineering",
  "Information Technology",
  "Electronics and Communication",
  "Mechanical Engineering",
];

export const initialStudents = [
  { id: 1, rollNumber: "220102801", sapId: "1000019238", fullName: "RAJABABU PATEL", cemail: "1000019238@dit.edu.in", pemail: "rajababu@gmail.com", department: "Computer Science and Engineering", section: "A" },
  { id: 2, rollNumber: "220102802", sapId: "1000019409", fullName: "NAWAL PATEL", cemail: "1000019409@dit.edu.in", pemail: "nawal@gmail.com", department: "Computer Science and Engineering", section: "A" },
  { id: 3, rollNumber: "220102803", sapId: "1000019239", fullName: "SUBASH YADAV", cemail: "1000019239@dit.edu.in", pemail: "subash@gmail.com", department: "Computer Science and Engineering", section: "B" },
  { id: 4, rollNumber: "220102804", sapId: "1000019362", fullName: "SURAJ GUPTA", cemail: "1000019309@dit.edu.in", pemail: "suraj@gmail.com", department: "Computer Science and Engineering", section: "A" },
];

export const initialFaculty = [
  { id: 1, employeeId: "EMP1001", sapId: "EMP1001", fullName: "DR. SAMPLE FACULTY", designation: "Assistant Professor", department: "Computer Science and Engineering", phone: "+91-9000000000", cemail: "department@dit.edu.in", pemail: "", isActive: true },
  { id: 2, employeeId: "EMP1002", sapId: "EMP1002", fullName: "PROF. NEHA SINGH", designation: "Associate Professor", department: "Information Technology", phone: "+91-9000000001", cemail: "EMP1002@dit.edu.in", pemail: "", isActive: true },
  { id: 3, employeeId: "EMP1003", sapId: "EMP1003", fullName: "DR. ENA JAIN", designation: "Professor", department: "Electronics and Communication", phone: "+91-9000000002", cemail: "EMP1003@dit.edu.in", pemail: "", isActive: false },
];

export const initialNotices = [
  { id: 1, title: "Mid-semester exam schedule released", audience: "All", date: "24 Nov 2026" },
  { id: 2, title: "Faculty meeting on Friday, 3:30 PM", audience: "Faculty", date: "23 Nov 2026" },
  { id: 3, title: "Submit internal marks by 30 Nov", audience: "Faculty", date: "20 Nov 2026" },
];

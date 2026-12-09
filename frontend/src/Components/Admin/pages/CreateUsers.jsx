import { useMemo, useState } from "react";

const API_BASE = "http://localhost:5122/api";

const ALLOWED_ROLES = ["Student", "Teacher"];

const SAMPLE_CSV =
  "role,id,rollNo,fullName,personalEmail,departmentCode,sectionCode,designation,phone\n" +
  "Student,1000019300,R2021045,SAMPLE STUDENT,sample.student@gmail.com,,CS101,,\n" +
  "Teacher,EMP2001,,DR. SAMPLE TEACHER,sample.teacher@gmail.com,CSE,,, \n";

// CSV parser supporting quoted values and escaped quotes.
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");

  if (lines.length < 2) return [];

  const split = (line) => {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  };

  const headers = split(lines[0]).map((header) =>
    header.replace(/^\uFEFF/, "").trim(),
  );

  return lines.slice(1).map((line) => {
    const cells = split(line);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = cells[index] ?? "";
    });

    return row;
  });
}

function CreateUsers({
  user,
  students,
  setStudents,
  faculty,
  setFaculty,
  sections,
  departments,
  programs = [],
  admissionBatches = [],
  admissionBatchLoading = false,
  admissionBatchError = "",
  loading = false,
  sectionLoading = false,
  departmentLoading = false,
  departmentError = "",
}) {
  const [tab, setTab] = useState("single");

  const emptyForm = {
    role: "Student",

    // Student identifiers
    id: "",
    rollNo: "",
    admissionNumber: "",

    // Personal information
    fullName: "",
    fatherName: "",
    dateOfBirth: "",
    gender: "",
    personalEmail: "",
    phone: "",
    permanentAddress: "",

    // Admission information
    admissionDate: "",
    admissionBatchId: "",
    sectionId: "",

    // Previous education
    previousQualification: "",
    previousInstitution: "",
    previousBoardUniversity: "",
    previousEducationScore: "",
    previousEducationScoreType: "",

    // Teacher fields
    departmentId: "",
    designation: "",
    teacherDateOfBirth: "",
    teacherGender: "",
    teacherAddress: "",
    qualification: "",
    specialization: "",
    joiningDate: "",
  };

  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [preview, setPreview] = useState([]);
  const [fileName, setFileName] = useState("");
  const [summary, setSummary] = useState(null);
  const [importing, setImporting] = useState(false);

  // Find the selected admission batch.
  const selectedAdmissionBatch = admissionBatches.find(
    (batch) => Number(batch.id) === Number(form.admissionBatchId),
  );

  // Find the program connected to the selected admission batch.
  const selectedProgram = programs.find(
    (program) =>
      Number(program.id) === Number(selectedAdmissionBatch?.programId),
  );

  // Show only sections belonging to the selected program's department.
  const availableStudentSections = selectedProgram
    ? sections.filter(
        (section) =>
          Number(section.departmentId) ===
            Number(selectedProgram.departmentId) && section.isActive !== false,
      )
    : [];

  console.log("===== STUDENT SECTION DEBUG =====");
  console.log("Admission Batches:", admissionBatches);
  console.log("Selected Batch:", selectedAdmissionBatch);
  console.log("Programs:", programs);
  console.log("Selected Program:", selectedProgram);
  console.log("All Sections:", sections);
  console.log("Available Sections:", availableStudentSections);
  console.log("Selected Batch ID:", form.admissionBatchId);
  console.log("================================");

  const existingStudentIds = useMemo(
    () =>
      new Set(students.map((student) => String(student.sapId).toLowerCase())),
    [students],
  );

  const existingRollNumbers = useMemo(
    () =>
      new Set(
        students.map((student) => String(student.rollNumber).toLowerCase()),
      ),
    [students],
  );

  const existingTeacherIds = useMemo(
    () =>
      new Set(
        faculty.map((teacher) => String(teacher.employeeId).toLowerCase()),
      ),
    [faculty],
  );

  const getSelectedSection = (code) =>
    sections.find(
      (section) =>
        String(section.code).toLowerCase() === String(code).toLowerCase(),
    );

  const getSelectedDepartment = (code) =>
    departments.find(
      (department) =>
        String(department.code).toLowerCase() === String(code).toLowerCase(),
    );

  // Existing CSV validation.
  const validateRow = (row, seen) => {
    const role = String(row.role ?? "").trim();
    const id = String(row.id ?? "").trim();
    const rollNo = String(row.rollNo ?? "").trim();
    const fullName = String(row.fullName ?? "").trim();
    const personalEmail = String(row.personalEmail ?? "").trim();

    if (!ALLOWED_ROLES.includes(role)) {
      return "Role must be Student or Teacher.";
    }

    if (!id || !fullName || !personalEmail) {
      return "ID, full name, and personal email are required.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
      return "Invalid personal email.";
    }

    if (role === "Student") {
      if (!rollNo) return "Student roll number is required.";

      if (
        existingStudentIds.has(id.toLowerCase()) ||
        seen.studentIds.has(id.toLowerCase())
      ) {
        return "Student SAP ID already exists.";
      }

      if (
        existingRollNumbers.has(rollNo.toLowerCase()) ||
        seen.rollNumbers.has(rollNo.toLowerCase())
      ) {
        return "Student roll number already exists.";
      }

      const section = getSelectedSection(row.sectionCode);

      if (!section) {
        return "Invalid or inactive section code.";
      }
    }

    if (role === "Teacher") {
      if (
        existingTeacherIds.has(id.toLowerCase()) ||
        seen.teacherIds.has(id.toLowerCase())
      ) {
        return "Teacher Employee ID already exists.";
      }

      const department = getSelectedDepartment(row.departmentCode);

      if (!department) {
        return "Invalid or inactive department code.";
      }
    }

    return "";
  };

  const markSeen = (seen, row) => {
    const id = String(row.id).trim().toLowerCase();

    if (row.role === "Student") {
      seen.studentIds.add(id);
      seen.rollNumbers.add(String(row.rollNo).trim().toLowerCase());
    } else {
      seen.teacherIds.add(id);
    }
  };

  const newSeen = () => ({
    studentIds: new Set(),
    rollNumbers: new Set(),
    teacherIds: new Set(),
  });

  const getErrorMessage = async (response) => {
    try {
      const data = await response.json();

      if (data.message) return data.message;

      if (data.errors) {
        return Object.values(data.errors).flat().join(" ");
      }

      if (data.title) return data.title;

      return `Request failed with status ${response.status}.`;
    } catch {
      return `Request failed with status ${response.status}.`;
    }
  };

  const createUser = async (row) => {
    if (!user?.token) {
      throw new Error("Admin authentication token is missing.");
    }

    let endpoint;
    let payload;

    if (row.role === "Student") {
      const section = row.sectionId
        ? sections.find((item) => Number(item.id) === Number(row.sectionId))
        : getSelectedSection(row.sectionCode);

      if (!section) {
        throw new Error("Please select a valid student section.");
      }

      endpoint = `${API_BASE}/Students`;

      // Expanded payload for the Single Student Registration form.
      if (row.isSingleRegistration) {
        payload = {
          sapId: row.id.trim(),
          admissionNumber: row.admissionNumber.trim(),
          rollNumber: row.rollNo.trim(),
          fullName: row.fullName.trim(),
          fatherName: row.fatherName?.trim() || null,
          dateOfBirth: row.dateOfBirth,
          gender: row.gender,
          personalEmail: row.personalEmail.trim(),
          mobileNumber: row.phone.trim(),
          permanentAddress: row.permanentAddress.trim(),
          admissionDate: row.admissionDate,
          admissionBatchId: Number(row.admissionBatchId),
          sectionId: Number(section.id),
          previousQualification: row.previousQualification.trim() || null,
          previousInstitution: row.previousInstitution.trim() || null,
          previousBoardUniversity: row.previousBoardUniversity.trim() || null,
          previousEducationScore:
            row.previousEducationScore === ""
              ? null
              : Number(row.previousEducationScore),
          previousEducationScoreType: row.previousEducationScoreType || null,
        };
      } else {
        // Existing CSV payload remains unchanged.
        payload = {
          sapId: row.id.trim(),
          rollNumber: row.rollNo.trim(),
          fullName: row.fullName.trim(),
          personalEmail: row.personalEmail.trim(),
          sectionId: Number(section.id),
        };
      }
    } else {
      const department = row.departmentId
        ? departments.find(
            (item) => Number(item.id) === Number(row.departmentId),
          )
        : getSelectedDepartment(row.departmentCode);

      if (!department) {
        throw new Error("Please select a valid teacher department.");
      }

      endpoint = `${API_BASE}/Teachers`;

      payload = {
        employeeId: row.id.trim(),
        fullName: row.fullName.trim(),
        designation: row.designation?.trim() || null,
        departmentId: Number(department.id),
        phone: row.phone?.trim() || null,
        personalEmail: row.personalEmail.trim(),

        dateOfBirth: row.teacherDateOfBirth || null,
        gender: row.teacherGender || null,
        permanentAddress: row.teacherAddress?.trim() || null,
        qualification: row.qualification?.trim() || null,
        specialization: row.specialization?.trim() || null,
        joiningDate: row.joiningDate || null,

        isActive: true,
      };
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    return await response.json();
  };

  const addCreatedUser = (role, data, fallback) => {
    if (role === "Student") {
      setStudents((previous) => [
        ...previous,
        {
          id: data.id,
          sapId: data.sapId ?? fallback.id,
          admissionNumber:
            data.admissionNumber ?? fallback.admissionNumber ?? "",
          rollNumber: data.rollNumber ?? fallback.rollNo,
          fullName: data.fullName ?? fallback.fullName,
          dateOfBirth: data.dateOfBirth ?? fallback.dateOfBirth ?? "",
          gender: data.gender ?? fallback.gender ?? "",
          cemail: data.email ?? `${fallback.id}@dit.edu.in`,
          personalEmail: data.personalEmail ?? fallback.personalEmail ?? "",
          mobileNumber: data.mobileNumber ?? fallback.phone ?? "",
          permanentAddress:
            data.permanentAddress ?? fallback.permanentAddress ?? "",
          admissionDate: data.admissionDate ?? fallback.admissionDate ?? "",
          admissionBatchId:
            data.admissionBatchId ?? Number(fallback.admissionBatchId),
          section: data.sectionCode ?? fallback.sectionCode ?? "",
          sectionId: data.sectionId ?? Number(fallback.sectionId),

          status: data.status ?? "Active",
          department: "",
        },
      ]);
    } else {
      setFaculty((previous) => [
        ...previous,
        {
          id: data.id,
          employeeId: data.employeeId ?? fallback.id,
          fullName: data.fullName ?? fallback.fullName,
          designation: data.designation ?? fallback.designation ?? "",
          departmentId: data.departmentId ?? Number(fallback.departmentId),
          department: data.departmentName ?? fallback.departmentName ?? "",
          phone: data.phone ?? fallback.phone ?? "",
          cemail: data.email ?? `${fallback.id}@dit.edu.in`,
          pemail: fallback.personalEmail,
          dateOfBirth: data.dateOfBirth ?? fallback.teacherDateOfBirth ?? "",
          gender: data.gender ?? fallback.teacherGender ?? "",
          permanentAddress:
            data.permanentAddress ?? fallback.teacherAddress ?? "",
          qualification: data.qualification ?? fallback.qualification ?? "",
          specialization: data.specialization ?? fallback.specialization ?? "",
          joiningDate: data.joiningDate ?? fallback.joiningDate ?? "",
          profilePhotoPath: data.profilePhotoPath ?? "",
          isActive: data.isActive ?? true,
        },
      ]);
    }
  };

  const handleRoleChange = (role) => {
    setForm({
      ...emptyForm,
      role,
    });

    setMessage(null);
  };

  const handleIdChange = (id) => {
    setForm((previous) => ({
      ...previous,
      id,
    }));
  };

  const handleSingleSubmit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (
      !form.id.trim() ||
      !form.fullName.trim() ||
      !form.personalEmail.trim()
    ) {
      setMessage({
        type: "error",
        text: "Please complete all required fields.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.personalEmail.trim())) {
      setMessage({
        type: "error",
        text: "Please enter a valid personal email address.",
      });
      return;
    }

    if (form.role === "Student") {
      const requiredStudentFields = [
        form.rollNo,
        form.admissionNumber,
        form.dateOfBirth,
        form.gender,
        form.phone,
        form.permanentAddress,
        form.admissionDate,
        form.admissionBatchId,
        form.sectionId,
      ];

      if (requiredStudentFields.some((value) => !String(value).trim())) {
        setMessage({
          type: "error",
          text: "Please complete all required student and admission fields.",
        });
        return;
      }

      if (!selectedAdmissionBatch || !selectedProgram) {
        setMessage({
          type: "error",
          text: "Please select a valid admission batch and program.",
        });
        return;
      }

      if (
        !availableStudentSections.some(
          (section) => Number(section.id) === Number(form.sectionId),
        )
      ) {
        setMessage({
          type: "error",
          text: "Please select a section belonging to the selected program's department.",
        });
        return;
      }

      if (
        form.previousEducationScore !== "" &&
        (Number(form.previousEducationScore) < 0 ||
          Number(form.previousEducationScore) > 100)
      ) {
        setMessage({
          type: "error",
          text: "Previous education score must be between 0 and 100.",
        });
        return;
      }
    }

    if (form.role === "Teacher" && !form.departmentId) {
      setMessage({
        type: "error",
        text: "Please select a department.",
      });
      return;
    }

    try {
      setSubmitting(true);

      const created = await createUser({
        ...form,
        isSingleRegistration: true,
      });

      addCreatedUser(form.role, created, {
        ...form,
        sectionCode:
          sections.find(
            (section) => Number(section.id) === Number(form.sectionId),
          )?.code ?? "",
        departmentName:
          departments.find(
            (department) => Number(department.id) === Number(form.departmentId),
          )?.name ?? "",
      });

      const createdName = form.fullName;

      setMessage({
        type: "ok",
        text: `${createdName} created successfully. The backend generated the login credentials.`,
      });

      setForm({
        ...emptyForm,
        role: form.role,
      });
    } catch (error) {
      console.error("User creation error:", error);

      setMessage({
        type: "error",
        text: error.message || "Unable to create user.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // CSV upload and preview.
  const handleFile = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSummary(null);
    setFileName(file.name);

    const rows = parseCsv(await file.text());
    const seen = newSeen();

    const checked = rows.map((row) => {
      const normalized = {
        role: String(row.role ?? "").trim(),
        id: String(row.id ?? "").trim(),
        rollNo: String(row.rollNo ?? "").trim(),
        fullName: String(row.fullName ?? "").trim(),
        personalEmail: String(row.personalEmail ?? "").trim(),
        sectionCode: String(row.sectionCode ?? "").trim(),
        departmentCode: String(row.departmentCode ?? "").trim(),
        designation: String(row.designation ?? "").trim(),
        phone: String(row.phone ?? "").trim(),
      };

      const error = validateRow(normalized, seen);

      if (!error) markSeen(seen, normalized);

      return {
        row: normalized,
        error,
      };
    });

    setPreview(checked);
  };

  const validRows = preview
    .filter((item) => !item.error)
    .map((item) => item.row);

  const invalidCount = preview.length - validRows.length;

  const handleImport = async () => {
    if (!validRows.length) return;

    setImporting(true);
    setSummary(null);

    let created = 0;
    const failures = [];

    for (const row of validRows) {
      try {
        const createdData = await createUser(row);

        const section = getSelectedSection(row.sectionCode);
        const department = getSelectedDepartment(row.departmentCode);

        addCreatedUser(row.role, createdData, {
          ...row,
          sectionId: section?.id,
          departmentId: department?.id,
          departmentName: department?.name,
        });

        created++;
      } catch (error) {
        failures.push({
          id: row.id,
          name: row.fullName,
          message: error.message,
        });
      }
    }

    setSummary({
      created,
      skipped: invalidCount,
      failed: failures.length,
      failures,
    });

    setPreview([]);
    setFileName("");
    setImporting(false);
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(
      new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" }),
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = "users_template.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const inputCls = "border border-gray-300 rounded-lg p-2 text-sm w-full";

  const departmentsReady = !departmentLoading && !departmentError;

  return (
    <div className="bg-white rounded-lg p-6">
      <h2 className="text-xl font-bold text-blue-950 mb-4">Create Users</h2>

      <div className="flex gap-2 mb-6">
        {[
          ["single", "Single User"],
          ["bulk", "Bulk Upload (CSV)"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm rounded ${
              tab === key
                ? "bg-blue-950 text-white"
                : "bg-slate-200 hover:bg-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "single" && (
        <form
          onSubmit={handleSingleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl"
        >
          <label className="text-sm">
            Role
            <select
              value={form.role}
              onChange={(event) => handleRoleChange(event.target.value)}
              className={inputCls}
              disabled={submitting}
            >
              {ALLOWED_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            {form.role === "Student" ? "SAP ID" : "Employee ID"}
            <input
              value={form.id}
              onChange={(event) => handleIdChange(event.target.value)}
              placeholder={
                form.role === "Student" ? "e.g. 1000019300" : "e.g. EMP2001"
              }
              className={inputCls}
              required
              disabled={submitting}
            />
          </label>

          {form.role === "Student" ? (
            <>
              <div className="md:col-span-2 border-b pb-2 mt-2">
                <h3 className="font-semibold text-blue-950">
                  Personal Information
                </h3>
              </div>

              <label className="text-sm">
                Full Name
                <input
                  value={form.fullName}
                  onChange={(event) =>
                    setForm({ ...form, fullName: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Father's Name
                <input
                  value={form.fatherName}
                  onChange={(event) =>
                    setForm({ ...form, fatherName: event.target.value })
                  }
                  placeholder="Enter father's name"
                  maxLength={150}
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Date of Birth
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(event) =>
                    setForm({ ...form, dateOfBirth: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Gender
                <select
                  value={form.gender}
                  onChange={(event) =>
                    setForm({ ...form, gender: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="text-sm">
                Personal Email
                <input
                  type="email"
                  value={form.personalEmail}
                  onChange={(event) =>
                    setForm({ ...form, personalEmail: event.target.value })
                  }
                  placeholder="name@gmail.com"
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Mobile Number
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm md:col-span-2">
                Permanent Address
                <textarea
                  value={form.permanentAddress}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      permanentAddress: event.target.value,
                    })
                  }
                  className={inputCls}
                  rows={2}
                  required
                  disabled={submitting}
                />
              </label>

              <div className="md:col-span-2 border-b pb-2 mt-3">
                <h3 className="font-semibold text-blue-950">
                  Student Identifiers
                </h3>
              </div>

              <label className="text-sm">
                Roll Number
                <input
                  value={form.rollNo}
                  onChange={(event) =>
                    setForm({ ...form, rollNo: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Admission Number
                <input
                  value={form.admissionNumber}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      admissionNumber: event.target.value,
                    })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <div className="md:col-span-2 border-b pb-2 mt-3">
                <h3 className="font-semibold text-blue-950">
                  Admission Information
                </h3>
              </div>

              <label className="text-sm">
                Admission Date
                <input
                  type="date"
                  value={form.admissionDate}
                  onChange={(event) =>
                    setForm({ ...form, admissionDate: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Admission Batch
                <select
                  value={form.admissionBatchId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      admissionBatchId: event.target.value,
                      sectionId: "",
                    })
                  }
                  className={inputCls}
                  required
                  disabled={submitting || admissionBatchLoading}
                >
                  <option value="">
                    {admissionBatchLoading
                      ? "Loading admission batches..."
                      : "Select admission batch"}
                  </option>

                  {admissionBatches
                    .filter((batch) => batch.isActive)
                    .map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.name} ({batch.admissionYear})
                      </option>
                    ))}
                </select>
              </label>

              <label className="text-sm">
                Section
                <select
                  value={form.sectionId}
                  onChange={(event) =>
                    setForm({ ...form, sectionId: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={
                    submitting ||
                    sectionLoading ||
                    !form.admissionBatchId ||
                    availableStudentSections.length === 0
                  }
                >
                  <option value="">
                    {!form.admissionBatchId
                      ? "Select admission batch first"
                      : sectionLoading
                        ? "Loading sections..."
                        : "Select section"}
                  </option>

                  {availableStudentSections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.code}
                    </option>
                  ))}
                </select>
              </label>

              {admissionBatchError && (
                <p className="md:col-span-2 text-sm text-red-600">
                  {admissionBatchError}
                </p>
              )}

              <div className="md:col-span-2 border-b pb-2 mt-3">
                <h3 className="font-semibold text-blue-950">
                  Previous Education (Optional)
                </h3>
              </div>

              <label className="text-sm">
                Previous Qualification
                <input
                  value={form.previousQualification}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousQualification: event.target.value,
                    })
                  }
                  placeholder="12th / Diploma"
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Institution
                <input
                  value={form.previousInstitution}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousInstitution: event.target.value,
                    })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Board / University
                <input
                  value={form.previousBoardUniversity}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousBoardUniversity: event.target.value,
                    })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Percentage / CGPA
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.previousEducationScore}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousEducationScore: event.target.value,
                    })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Score Type
                <select
                  value={form.previousEducationScoreType}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousEducationScoreType: event.target.value,
                    })
                  }
                  className={inputCls}
                  disabled={submitting}
                >
                  <option value="">Select score type</option>
                  <option value="Percentage">Percentage</option>
                  <option value="CGPA">CGPA</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="text-sm">
                Full Name
                <input
                  value={form.fullName}
                  onChange={(event) =>
                    setForm({ ...form, fullName: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Personal Email
                <input
                  type="email"
                  value={form.personalEmail}
                  onChange={(event) =>
                    setForm({ ...form, personalEmail: event.target.value })
                  }
                  placeholder="name@gmail.com"
                  className={inputCls}
                  required
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Department
                <select
                  value={form.departmentId}
                  onChange={(event) =>
                    setForm({ ...form, departmentId: event.target.value })
                  }
                  className={inputCls}
                  required
                  disabled={submitting || !departmentsReady}
                >
                  <option value="">
                    {departmentLoading
                      ? "Loading departments..."
                      : "Select department"}
                  </option>

                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name} ({department.code})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm">
                Designation (Optional)
                <input
                  value={form.designation}
                  onChange={(event) =>
                    setForm({ ...form, designation: event.target.value })
                  }
                  placeholder="Assistant Professor"
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Phone (Optional)
                <input
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Date of Birth
                <input
                  type="date"
                  value={form.teacherDateOfBirth}
                  onChange={(event) =>
                    setForm({ ...form, teacherDateOfBirth: event.target.value })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Gender
                <select
                  value={form.teacherGender}
                  onChange={(event) =>
                    setForm({ ...form, teacherGender: event.target.value })
                  }
                  className={inputCls}
                  disabled={submitting}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="text-sm md:col-span-2">
                Permanent Address
                <textarea
                  value={form.teacherAddress}
                  onChange={(event) =>
                    setForm({ ...form, teacherAddress: event.target.value })
                  }
                  className={inputCls}
                  rows={2}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Qualification
                <input
                  value={form.qualification}
                  onChange={(event) =>
                    setForm({ ...form, qualification: event.target.value })
                  }
                  placeholder="M.Tech / Ph.D."
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Specialization
                <input
                  value={form.specialization}
                  onChange={(event) =>
                    setForm({ ...form, specialization: event.target.value })
                  }
                  placeholder="Data Science / AI"
                  className={inputCls}
                  disabled={submitting}
                />
              </label>

              <label className="text-sm">
                Date of Joining
                <input
                  type="date"
                  value={form.joiningDate}
                  onChange={(event) =>
                    setForm({ ...form, joiningDate: event.target.value })
                  }
                  className={inputCls}
                  disabled={submitting}
                />
              </label>
            </>
          )}

          {departmentError && form.role === "Teacher" && (
            <p className="md:col-span-2 text-sm text-red-600">
              {departmentError}
            </p>
          )}

          <div className="md:col-span-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-950">
            The backend automatically generates the college email and a
            temporary login password. Credentials are queued for delivery to the
            personal email address.
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={
                submitting ||
                loading ||
                (form.role === "Student" &&
                  (sectionLoading || admissionBatchLoading)) ||
                (form.role === "Teacher" &&
                  (departmentLoading || !!departmentError))
              }
              className="bg-blue-950 hover:bg-blue-800 disabled:bg-gray-400 text-white text-sm px-4 py-2 rounded"
            >
              {submitting ? "Creating..." : "Create User"}
            </button>

            {message && (
              <span
                className={`text-sm ${
                  message.type === "ok" ? "text-green-700" : "text-red-600"
                }`}
              >
                {message.text}
              </span>
            )}
          </div>
        </form>
      )}

      {tab === "bulk" && (
        <div>
          <p className="text-sm text-gray-600 mb-3">
            Upload a CSV file using the template. Use <b>Student</b> or{" "}
            <b>Teacher</b> as the role. For Students, provide a section code.
            For Teachers, provide a department code. Do not include passwords or
            college email addresses.
          </p>

          <p className="text-xs text-gray-500 mb-3">
            CSV columns:{" "}
            <code>
              role,id,rollNo,fullName,personalEmail,departmentCode,sectionCode,designation,phone
            </code>
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <input
              type="file"
              accept=".csv"
              onChange={handleFile}
              className="text-sm"
              disabled={importing}
            />

            <button
              type="button"
              onClick={downloadTemplate}
              className="text-blue-900 hover:underline text-sm"
            >
              Download sample template
            </button>
          </div>

          {summary && (
            <div className="rounded-lg border border-gray-200 p-4 mb-4 text-sm">
              <p className="font-semibold text-gray-900 mb-2">
                Import completed
              </p>

              <p className="text-green-700">
                Successfully created: {summary.created}
              </p>

              <p className="text-amber-700">
                Skipped during validation: {summary.skipped}
              </p>

              <p className="text-red-600">
                Failed at backend: {summary.failed}
              </p>

              {summary.failures.length > 0 && (
                <div className="mt-3">
                  <p className="font-semibold mb-2">Failed records</p>

                  <ul className="list-disc pl-5 space-y-1">
                    {summary.failures.map((failure, index) => (
                      <li key={`${failure.id}-${index}`}>
                        {failure.name} ({failure.id}): {failure.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {preview.length > 0 && (
            <>
              <p className="text-sm mb-2">
                <b>{fileName}</b>: {validRows.length} valid, {invalidCount} with
                problems
              </p>

              <div className="overflow-x-auto max-h-80 overflow-y-auto border border-gray-200 rounded">
                <table className="w-full text-sm text-left">
                  <thead className="bg-blue-950 text-white sticky top-0">
                    <tr>
                      <th className="p-2">Role</th>
                      <th className="p-2">ID</th>
                      <th className="p-2">Roll No</th>
                      <th className="p-2">Name</th>
                      <th className="p-2">Personal Email</th>
                      <th className="p-2">Department Code</th>
                      <th className="p-2">Section Code</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {preview.map(({ row, error }, index) => (
                      <tr
                        key={index}
                        className={error ? "bg-red-50" : "odd:bg-blue-50"}
                      >
                        <td className="p-2">{row.role}</td>
                        <td className="p-2">{row.id}</td>
                        <td className="p-2">{row.rollNo}</td>
                        <td className="p-2">{row.fullName}</td>
                        <td className="p-2">{row.personalEmail}</td>
                        <td className="p-2">{row.departmentCode}</td>
                        <td className="p-2">{row.sectionCode}</td>

                        <td
                          className={`p-2 font-semibold ${
                            error ? "text-red-600" : "text-green-700"
                          }`}
                        >
                          {error || "Valid"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={validRows.length === 0 || importing}
                className="mt-4 bg-blue-950 hover:bg-blue-800 disabled:bg-gray-400 text-white text-sm px-4 py-2 rounded"
              >
                {importing
                  ? "Importing..."
                  : `Import ${validRows.length} valid users`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default CreateUsers;

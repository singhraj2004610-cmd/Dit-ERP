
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
    header.replace(/^\uFEFF/, "").trim()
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
  loading = false,
  sectionLoading = false,
  departmentLoading = false,
  departmentError = "",
}) {
  const [tab, setTab] = useState("single");

  const emptyForm = {
    role: "Student",
    id: "",
    rollNo: "",
    fullName: "",
    personalEmail: "",
    sectionId: "",
    departmentId: "",
    designation: "",
    phone: "",
  };

  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [preview, setPreview] = useState([]);
  const [fileName, setFileName] = useState("");
  const [summary, setSummary] = useState(null);
  const [importing, setImporting] = useState(false);

  const existingStudentIds = useMemo(
    () => new Set(students.map((student) => String(student.sapId).toLowerCase())),
    [students]
  );

  const existingRollNumbers = useMemo(
    () =>
      new Set(
        students.map((student) => String(student.rollNumber).toLowerCase())
      ),
    [students]
  );

  const existingTeacherIds = useMemo(
    () =>
      new Set(
        faculty.map((teacher) =>
          String(teacher.employeeId).toLowerCase()
        )
      ),
    [faculty]
  );

  const getSelectedSection = (code) =>
    sections.find(
      (section) =>
        String(section.code).toLowerCase() === String(code).toLowerCase()
    );

  const getSelectedDepartment = (code) =>
    departments.find(
      (department) =>
        String(department.code).toLowerCase() === String(code).toLowerCase()
    );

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

      payload = {
        sapId: row.id.trim(),
        rollNumber: row.rollNo.trim(),
        fullName: row.fullName.trim(),
        personalEmail: row.personalEmail.trim(),
        sectionId: Number(section.id),
      };
    } else {
      const department = row.departmentId
        ? departments.find(
            (item) => Number(item.id) === Number(row.departmentId)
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
        rollNumber: data.rollNumber ?? fallback.rollNo,
        fullName: data.fullName ?? fallback.fullName,
        cemail: data.email ?? `${fallback.id}@dit.edu.in`,
        personalEmail:
          data.personalEmail ?? fallback.personalEmail ?? "",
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
        departmentId:
          data.departmentId ?? Number(fallback.departmentId),
        department:
          data.departmentName ?? fallback.departmentName ?? "",
        phone: data.phone ?? fallback.phone ?? "",
        cemail: data.email ?? `${fallback.id}@dit.edu.in`,
        pemail: fallback.personalEmail,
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

  // Validate personal email
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.personalEmail.trim())) {
    setMessage({
      type: "error",
      text: "Please enter a valid personal email address.",
    });
    return;
  }

  if (
    form.role === "Student" &&
    (!form.rollNo.trim() || !form.sectionId)
  ) {
    setMessage({
      type: "error",
      text: "Student roll number and section are required.",
    });
    return;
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

    const created = await createUser(form);

    addCreatedUser(form.role, created, {
      ...form,
      sectionCode:
        sections.find(
          (section) => Number(section.id) === Number(form.sectionId)
        )?.code ?? "",
      departmentName:
        departments.find(
          (department) =>
            Number(department.id) === Number(form.departmentId)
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
      new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = "users_template.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const inputCls = "border border-gray-300 rounded-lg p-2 text-sm w-full";

  const departmentsReady = !departmentLoading && !departmentError;
  const sectionsReady = !sectionLoading;

  return (
    <div className="bg-white rounded-lg p-6">
      <h2 className="text-xl font-bold text-blue-950 mb-4">
        Create Users
      </h2>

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

          {form.role === "Student" && (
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
          )}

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

          {form.role === "Student" ? (
            <label className="text-sm">
              Section
              <select
                value={form.sectionId}
                onChange={(event) =>
                  setForm({ ...form, sectionId: event.target.value })
                }
                className={inputCls}
                required
                disabled={submitting || !sectionsReady}
              >
                <option value="">
                  {sectionLoading ? "Loading sections..." : "Select section"}
                </option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.code}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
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
            </>
          )}

          {departmentError && form.role === "Teacher" && (
            <p className="md:col-span-2 text-sm text-red-600">
              {departmentError}
            </p>
          )}

          <div className="md:col-span-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-950">
            The backend automatically generates the college email and a
            temporary login password. Credentials are queued for delivery to
            the personal email address.
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={
                submitting ||
                loading ||
                (form.role === "Student" && sectionLoading) ||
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
            For Teachers, provide a department code. Do not include passwords
            or college email addresses.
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
                <b>{fileName}</b>: {validRows.length} valid, {invalidCount}{" "}
                with problems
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

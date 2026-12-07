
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

function AdminHome({ students, faculty, notices, onSelectPage }) {
  const activeStudents = students.filter(
    (student) =>
      String(student.status ?? "Active").toLowerCase() === "active"
  ).length;

  const nonActiveStudents = students.length - activeStudents;

  const activeFaculty = faculty.filter((f) => f.isActive).length;

  const sectionCount = new Set(
    students
      .map((s) => s.section)
      .filter(Boolean)
  ).size;

  const recentNotices = notices
    .filter((notice) => notice.status !== "Cancelled")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  return (
    <div>
      <h1 className="text-center text-purple-900 mb-10 font-bold font-serif text-xl">
        ADMIN DASHBOARD
      </h1>

      <div className="flex flex-col bg-blue-100 gap-6 rounded-xl p-6 mx-15">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard
            top="Total"
            big="Students"
            small="All Records"
            icon="🎓"
            value={students.length}
          />

          <StatCard
            top="Active"
            big="Students"
            small="Currently Enrolled"
            icon="✅"
            value={activeStudents}
          />

          <StatCard
            top="Other"
            big="Students"
            small="Graduated / Transferred / Withdrawn"
            icon="📋"
            value={nonActiveStudents}
          />

          <StatCard
            top="Total"
            big="Faculty"
            small="Members"
            icon="👨‍🏫"
            value={faculty.length}
          />

          <StatCard
            top="Active"
            big="Faculty"
            small="Accounts"
            icon="✅"
            value={activeFaculty}
          />

          <StatCard
            top="Total"
            big="Sections"
            small="With Students"
            icon="📚"
            value={sectionCount}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white flex flex-col p-6 gap-4 rounded-lg">
            <p className="text-xs text-blue-900">
              <span className="text-3xl">⚡</span> Quick Actions
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onSelectPage("createUsers")}
                className="bg-blue-950 hover:bg-blue-800 text-white text-sm px-4 py-2 rounded"
              >
                Create User
              </button>

              <button
                onClick={() => onSelectPage("manageStudents")}
                className="bg-blue-950 hover:bg-blue-800 text-white text-sm px-4 py-2 rounded"
              >
                Manage Students
              </button>

              <button
                onClick={() => onSelectPage("manageFaculty")}
                className="bg-blue-950 hover:bg-blue-800 text-white text-sm px-4 py-2 rounded"
              >
                Manage Faculty
              </button>

              <button
                onClick={() => onSelectPage("adminNotices")}
                className="bg-blue-950 hover:bg-blue-800 text-white text-sm px-4 py-2 rounded"
              >
                Post Notice
              </button>
            </div>
          </div>

          <div className="bg-white flex flex-col p-6 gap-4 rounded-lg max-h-80">
            <p className="text-xs text-blue-900">
              <span className="text-3xl text-red-800">📢</span> Recent Notices
            </p>

            <div className="flex flex-col gap-4 overflow-y-auto min-h-0 pr-1">
              {recentNotices.length > 0 ? (
                recentNotices.map((n) => (
                  <div
                    key={n.id}
                    className="bg-blue-50 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <p className="font-medium">{n.title}</p>

                    <p className="text-xs text-gray-500">
                      {n.date} · {n.audience}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  No recent notices available.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminHome;

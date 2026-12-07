import { useEffect, useState } from "react";
import photo from "../../assets/react.svg";

function ADashboard({ user }) {
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [noticeError, setNoticeError] = useState("");

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        setLoadingNotices(true);
        setNoticeError("");

        const response = await fetch("http://localhost:5122/api/Notices", {
          headers: {
            Authorization: `Bearer ${user?.token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load notices.");
        }

        const data = await response.json();
        setNotices(Array.isArray(data) ? data : []);
      } catch (error) {
        setNoticeError(error.message || "Something went wrong.");
      } finally {
        setLoadingNotices(false);
      }
    };

    if (user?.token) {
      fetchNotices();
    } else {
      setNoticeError("Student authentication token not found.");
      setLoadingNotices(false);
    }
  }, [user?.token]);

  const formatNoticeDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div>
      <h1 className="text-center text-purple-900 mb-10 font-bold font-serif text-xl">
        ALUMNI DASHBOARD
      </h1>
      <div className="grid grid-rows-2 bg-blue-100 gap-6 rounded-xl p-4 pb-0 mx-15">
        {/* up grid */}
        <div className="grid grid-cols-2 gap-8 mx-6">
          <div className="grid grid-rows-3 ">
            <div className="grid grid-cols-2 gap-6 h-17">
              <div className="grid grid-cols-2">
                <p className="bg-red-800 text-white p-2 text-xs">
                  Current{" "}
                  <p>
                    <span className="text-base">Outstanding </span>Balance
                  </p>
                </p>
                <p className="bg-white p-4 text-center">
                  <span className="text-green-600 text-3xl">₹</span> 0
                </p>
              </div>
              <div className="grid grid-cols-2">
                <p className="bg-red-800 text-white p-2 text-xs">
                  Total{" "}
                  <p>
                    <span className="text-base">Credits </span>Earned
                  </p>
                </p>
                <p className="bg-white p-4 text-center">
                  <span className="text-3xl">⭐️</span>163
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 h-17">
              <div className="grid grid-cols-2">
                <p className="bg-red-800 text-white p-2 text-xs">
                  Total{" "}
                  <p>
                    <span className="text-base">Credits </span>Pending
                  </p>
                </p>
                <p className="bg-white p-4 text-center">
                  <span className="text-3xl">⭐️</span>0
                </p>
              </div>
              <div className="grid grid-cols-2">
                <p className="bg-red-800 text-white p-2 text-xs">
                  Current <p className="text-base">CGPA</p>
                </p>
                <p className="bg-white p-4 text-center">
                  <span className="text-3xl">🎯</span>7.43
                </p>
              </div>
            </div>
            <div className="bg-white p-3 rounded-lg">
              <p>Address</p>
              <p className="bg-blue-50 inline-block px-3 py-2">
                BIRGUNJ-22, DISTRICT-PARSA, NA, NA, NA country NEPAL
              </p>
            </div>
          </div>

          <div className="bg-white flex flex-col p-4 gap-6 rounded-lg">
            <div className="flex flex-row space-x-2">
              <img
                className="h-24 w-24 rounded-full object-cover"
                src={photo}
                alt="Student Profile"
              />
              {/* Personal Information */}
              <div className="flex flex-col items-start text-left space-y-2">
                <p className="text-xl font-bold">Rajababu Patel</p>
                <p className="text-sm">S/O-</p>
                <p className="text-sm">+977-9806817945</p>
                <p className="text-sm">1000019238@Dit.Edu.In</p>
                <p className="text-sm">
                  Bachelor of Technology in Computer Science and Engineering
                </p>
              </div>
            </div>

            {/* Academic Information */}
            <div className="flex flex-wrap justify-around gap-3 text-xs border-t pt-4">
              <p>ERP ID : 1000019238</p>
              <p>Roll No : 220102805</p>
              <p>Intake Year : 2022</p>
              <p>Admission Category : SAARC</p>
            </div>
          </div>
        </div>

        {/* down grid */}
        <div className="grid grid-cols-2 gap-6 h-40">
          <div className="bg-white flex flex-col items-center p-10 gap-6 rounded-lg">
            <p className="text-center text-xs text-blue-900">
              <span className="text-3xl">🎓</span> Degree Graduated On
            </p>
            <p className="bg-blue-50 inline-block px-3 py-2 border border-gray-200 rounded-lg">
              Batchelor of Technology in Computer Science and Engineering / Data
              Science and Analytics
            </p>
          </div>
          {/* <div className="bg-white flex flex-col items-center p-10 gap-6 rounded-lg">
            <p className="text-center text-xs text-blue-900"><span className="text-3xl text-red-800">☀️</span>  Degree Awarded On</p>
            <p className="bg-blue-50 inline-block px-3 py-2 border border-gray-200 rounded-lg">
              Degree will be awarded during Convocation
            </p>
          </div> */}
          <div className="bg-white flex flex-col p-6 gap-4 rounded-lg min-h-0">
            <p className="text-xs text-blue-900">
              <span className="text-3xl text-red-800">📢</span> Notices & Alerts
            </p>

            <div className="flex flex-col gap-4 overflow-y-auto min-h-0 pr-1">
              {loadingNotices ? (
                <p className="text-sm text-gray-500">Loading notices...</p>
              ) : noticeError ? (
                <p className="text-sm text-red-600">{noticeError}</p>
              ) : notices.length === 0 ? (
                <p className="text-sm text-gray-500">No notices available.</p>
              ) : (
                notices.map((n) => (
                  <div
                    key={n.id}
                    className="bg-blue-50 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <p className="font-medium">{n.title}</p>

                    {n.message && (
                      <p className="text-gray-600 mt-1">{n.message}</p>
                    )}

                    <p className="text-xs text-gray-500 mt-1">
                      {formatNoticeDate(n.createdAt)}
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

export default ADashboard;

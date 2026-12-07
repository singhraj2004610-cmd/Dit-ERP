
import { useEffect, useState } from "react";

function PostNotice({ user }) {
  const [list, setList] = useState([]);
  const [sections, setSections] = useState([]);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const token = user?.token;

  // Fetch teacher's assigned active sections
  useEffect(() => {
    const fetchSections = async () => {
      try {
        if (!token) {
          throw new Error("Authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/ClassAssignments/my",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load your assigned sections.");
        }

        const assignments = await response.json();

        // Remove duplicate sections because a teacher may teach
        // multiple courses in the same section.
        const uniqueSections = Array.from(
          new Map(
            assignments.map((assignment) => [
              assignment.sectionId,
              {
                id: assignment.sectionId,
                code: assignment.sectionCode,
              },
            ])
          ).values()
        );

        setSections(uniqueSections);

        if (uniqueSections.length > 0) {
          setSelectedSectionId(String(uniqueSections[0].id));
        }
      } catch (err) {
        setError(err.message || "Unable to load sections.");
      }
    };

    fetchSections();
  }, [token]);

  // Fetch teacher's notices
  useEffect(() => {
    const fetchNotices = async () => {
      try {
        if (!token) {
          throw new Error("Authentication token is missing.");
        }

        const response = await fetch(
          "http://localhost:5122/api/Notices",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load notices.");
        }

        const notices = await response.json();

        setList(
          notices.map((notice) => ({
            ...notice,
            date: notice.createdAt
              ? new Date(notice.createdAt).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "",
          }))
        );
      } catch (err) {
        setError(err.message || "Unable to load notices.");
      } finally {
        setLoading(false);
      }
    };

    fetchNotices();
  }, [token]);

  // Post a notice to the selected section
  const post = async (e) => {
    e.preventDefault();

    if (!title.trim() || !message.trim()) {
      setError("Please enter both a title and message.");
      return;
    }

    if (!selectedSectionId) {
      setError("Please select an assigned section.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const formData = new FormData();

      formData.append("Title", title.trim());
      formData.append("Message", message.trim());
      formData.append("TargetAudience", "Students");
      formData.append("Status", "Published");

      formData.append(
        "Recipients[0].RecipientType",
        "StudentSection"
      );

      formData.append(
        "Recipients[0].RecipientReferenceId",
        selectedSectionId
      );

      const response = await fetch(
        "http://localhost:5122/api/Notices",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to publish the notice."
        );
      }

      const newNotice = {
        ...data,
        date: data.createdAt
          ? new Date(data.createdAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "",
      };

      setList((previous) => [newNotice, ...previous]);

      setTitle("");
      setMessage("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-center text-purple-900 mb-6 font-bold font-serif text-xl">
        NOTICES
      </h1>

      <form
        onSubmit={post}
        className="flex flex-col gap-3 mb-6 max-w-xl"
      >
        <select
          required
          value={selectedSectionId}
          onChange={(e) => setSelectedSectionId(e.target.value)}
          disabled={sections.length === 0}
          className="border border-gray-300 rounded-lg p-2 bg-white"
        >
          <option value="">Select your section</option>

          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.code}
            </option>
          ))}
        </select>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter notice title..."
          className="border border-gray-300 rounded-lg p-2 bg-white"
        />

        <textarea
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a notice for your students..."
          rows={4}
          className="border border-gray-300 rounded-lg p-2 bg-white resize-y"
        />

        <button
          type="submit"
          disabled={submitting || sections.length === 0}
          className="bg-blue-950 hover:bg-blue-800 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg self-start"
        >
          {submitting ? "Posting..." : "Post Notice"}
        </button>
      </form>

      {error && (
        <p className="text-red-600 text-sm mb-4 max-w-xl">
          {error}
        </p>
      )}

      <div className="bg-white rounded-lg shadow max-w-xl">
        {loading ? (
          <p className="p-3 text-sm text-gray-500">
            Loading notices...
          </p>
        ) : list.length === 0 ? (
          <p className="p-3 text-sm text-gray-500">
            No notices available.
          </p>
        ) : (
          list.map((notice) => (
            <div
              key={notice.id}
              className="border-b p-3 text-sm"
            >
              <p className="font-semibold">{notice.title}</p>

              <p className="mt-1 text-gray-700 whitespace-pre-wrap">
                {notice.message}
              </p>

              <p className="text-xs text-gray-500 mt-2">
                {notice.date}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default PostNotice;

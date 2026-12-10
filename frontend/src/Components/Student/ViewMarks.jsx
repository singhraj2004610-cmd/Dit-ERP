
import React from "react";

export default function ViewMarks({ course, result, onClose }) {
  if (!course || !result) return null;

  const components = result.components || [];
  const scheme = course.scheme;

  const cutoffs = scheme?.gradeCutoffs || [];

  const format = (value) =>
    Number(value ?? 0).toFixed(2).replace(/\.00$/, "");

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Assessment & Marks
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {course.courseCode} - {course.courseName}
            </p>
            <p className="text-sm text-slate-500">
              {result.academicYearName} | {result.academicTermName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-700 text-white">
                <th className="px-4 py-3">Component</th>
                <th className="px-4 py-3 text-center">Conducted Marks</th>
                <th className="px-4 py-3 text-center">Weightage (%)</th>
                <th className="px-4 py-3 text-center">Obtained Marks</th>
                <th className="px-4 py-3 text-center">Weightage Marks</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {components.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-5 text-center text-gray-500">
                    No component marks available.
                  </td>
                </tr>
              ) : (
                components.map((component) => (
                  <tr key={component.componentId}>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {component.componentName}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {format(component.conductedMarks)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {format(component.weightage)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      {format(component.assessmentObtainedMarks)} /{" "}
                      {format(component.assessmentMaximumMarks)}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">
                      {format(component.weightageMarks)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 p-4">
          <div className="flex flex-wrap justify-between gap-3">
            <p className="text-slate-700">
              Obtained Marks:{" "}
              <strong>{format(result.obtainedMarks)} / 100</strong>
            </p>

            <p className="text-slate-700">
              Grade:{" "}
              <strong className="text-lg text-blue-700">
                {result.grade || "—"}
              </strong>
            </p>

            <p className="text-slate-700">
              Grade Point:{" "}
              <strong>{result.gradePoint ?? "—"}</strong>
            </p>
          </div>
        </div>

        <h3 className="mb-3 mt-6 text-center text-lg font-bold text-slate-800">
          Grade Cut-off Range
        </h3>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-700 text-white">
                <th className="px-4 py-3 text-left">From Marks</th>
                <th className="px-4 py-3 text-center">To Marks</th>
                <th className="px-4 py-3 text-center">Grade Point</th>
                <th className="px-4 py-3 text-center">Grade</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {cutoffs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-5 text-center text-gray-500">
                    Grade cutoff information is unavailable.
                  </td>
                </tr>
              ) : (
                cutoffs.map((cutoff) => (
                  <tr key={cutoff.id}>
                    <td className="px-4 py-3">
                      {format(cutoff.minimumPercentage)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {format(cutoff.maximumPercentage)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {format(cutoff.gradePoint)}
                    </td>
                    <td
                      className={`px-4 py-3 text-center font-semibold ${
                        cutoff.grade === "F"
                          ? "text-red-600"
                          : "text-green-600"
                      }`}
                    >
                      {cutoff.grade}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-700 px-5 py-2 text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

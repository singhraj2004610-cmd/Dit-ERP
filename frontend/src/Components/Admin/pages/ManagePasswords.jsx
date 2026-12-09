
import { useEffect, useMemo, useState } from "react";

const API = "http://localhost:5122/api/UserAccounts";

const WORDS = [
  "Amber", "Apple", "Autumn", "Blue", "Brave", "Bright",
  "Cedar", "Cloud", "Coral", "Crystal", "Dawn", "Delta",
  "Eagle", "Echo", "Emerald", "Falcon", "Forest", "Frost",
  "Golden", "Harbor", "Hazel", "Ivory", "Jasmine", "Jungle",
  "Kiwi", "Lake", "Lemon", "Lunar", "Maple", "Meadow",
  "Melody", "Mango", "Ocean", "Olive", "Orbit", "Orchid",
  "Peach", "Phoenix", "Pine", "Planet", "Quartz", "Rainbow",
  "River", "Robin", "Rocket", "Silver", "Sky", "Solar",
  "Sparrow", "Spring", "Star", "Summer", "Tiger", "Tulip",
  "Velvet", "Willow", "Winter", "Wolf", "Yellow", "Zephyr",
];

const SYMBOLS = ["!", "@", "#", "$", "%", "&", "*"];

function secureRandomIndex(max) {
  const range = 0x100000000;
  const limit = range - (range % max);
  const random = new Uint32Array(1);

  do {
    window.crypto.getRandomValues(random);
  } while (random[0] >= limit);

  return random[0] % max;
}

function generatePassword() {
  const first = WORDS[secureRandomIndex(WORDS.length)];
  let second = WORDS[secureRandomIndex(WORDS.length)];

  while (second === first) {
    second = WORDS[secureRandomIndex(WORDS.length)];
  }

  const number = String(10 + secureRandomIndex(90));
  const symbol = SYMBOLS[secureRandomIndex(SYMBOLS.length)];

  return `${first}-${second}-${number}${symbol}`;
}

function ManagePasswords({ user }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("All");
  const [selected, setSelected] = useState(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const headers = {
    Authorization: `Bearer ${user?.token}`,
  };

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API, { headers });

      if (!response.ok) {
        throw new Error(`Unable to load accounts (${response.status}).`);
      }

      const data = await response.json();
      setAccounts(data);
    } catch (err) {
      setError(err.message || "Unable to load user accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [user?.token]);

  const filteredAccounts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesRole = role === "All" || account.role === role;

      const matchesSearch =
        !term ||
        account.fullName?.toLowerCase().includes(term) ||
        account.loginEmail?.toLowerCase().includes(term) ||
        account.displayId?.toLowerCase().includes(term);

      return matchesRole && matchesSearch;
    });
  }, [accounts, role, search]);

  const openPasswordEditor = (account) => {
    setSelected(account);
    setPassword("");
    setConfirmPassword("");
    setMessage("");
    setShowPassword(false);
  };

  const handleGenerate = () => {
    const generated = generatePassword();
    setPassword(generated);
    setConfirmPassword(generated);
    setMessage("");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setMessage("Password copied to clipboard.");
    } catch {
      setMessage("Unable to copy. Please copy the password manually.");
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setMessage("");

    if (password.length < 8 || password.length > 100) {
      setMessage("Password must contain between 8 and 100 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API}/${selected.id}/reset-password`,
        {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ newPassword: password }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed.");
      }

      setMessage(data.message || "Password changed successfully.");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setMessage(err.message || "Unable to reset password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Manage Passwords
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Reset login passwords for Student and Teacher accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Total Accounts", value: accounts.length },
          {
            label: "Students",
            value: accounts.filter((a) => a.role === "Student").length,
          },
          {
            label: "Teachers",
            value: accounts.filter((a) => a.role === "Teacher").length,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or ID..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-2"
          >
            <option value="All">All Accounts</option>
            <option value="Student">Students</option>
            <option value="Teacher">Teachers</option>
          </select>

          <button
            type="button"
            onClick={loadAccounts}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-slate-500">
            Loading accounts...
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">ID</th>
                  <th className="p-3">Login Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="border-t border-slate-100">
                    <td className="p-3 font-medium text-slate-800">
                      {account.fullName}
                    </td>
                    <td className="p-3">{account.displayId}</td>
                    <td className="p-3">{account.loginEmail}</td>
                    <td className="p-3">{account.role}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          account.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {account.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => openPasswordEditor(account)}
                        className="rounded-lg bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700"
                      >
                        Change Password
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredAccounts.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-500">
                      No matching accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Change Password
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {selected.fullName} · {selected.role} · {selected.loginEmail}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-5 max-w-xl space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                New Password
              </label>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  maxLength={100}
                  placeholder="Enter a password or generate one"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
                />

                <button
                  type="button"
                  onClick={handleGenerate}
                  className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
                >
                  Generate
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                maxLength={100}
                placeholder="Enter the password again"
                className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
              >
                {showPassword ? "Hide Password" : "Show Password"}
              </button>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!password}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                Copy Password
              </button>

              <button
                type="submit"
                disabled={saving || !password || !confirmPassword}
                className="rounded-lg bg-green-600 px-5 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save New Password"}
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Generated passwords use cryptographically secure browser
              randomness. Share the new password securely with the account
              holder.
            </p>

            {message && (
              <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                {message}
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

export default ManagePasswords;

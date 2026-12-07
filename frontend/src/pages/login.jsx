import { useState } from "react";

const OutLook = ({ onSelectPage, onLoginSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setIsLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5122/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid email or password.");
        return;
      }

      const roleMap = {
        Admin: "admin",
        Teacher: "department",
        Student: "student",
      };

      const mappedRole = roleMap[data.role];

      if (!mappedRole) {
        setError("Your account has an unsupported role.");
        return;
      }

      onLoginSuccess({
        role: mappedRole,
        name: data.name,
        email: data.email,
        id: data.displayId,
        userId: data.userId,
        token: data.token,
        expiresAt: data.expiresAt,
        teacherId: data.teacherId,
        studentId: data.studentId,
      });
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="flex flex-col gap-4 text-gray-800">
      <h3 className="text-2xl font-bold text-center text-blue-950">
        Outlook Login
      </h3>

      <label htmlFor="email">Email</label>
      <input
        type="email"
        id="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="sapID@dit.edu.in"
        required
        className="border border-gray-300 rounded-lg p-3 w-full"
      />

      <label htmlFor="password">Password</label>
      <input
        type="password"
        id="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
        className="border border-gray-300 rounded-lg p-3 w-full"
      />

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={isLoading}
        className="bg-blue-950 text-white p-3 rounded-lg hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isLoading ? "Logging in..." : "Login"}
      </button>

      <button
        type="button"
        onClick={onSelectPage}
        disabled={isLoading}
        className="bg-gray-200 text-gray-800 p-3 rounded-lg hover:bg-gray-300"
      >
        Cancel
      </button>
    </form>
  );
};

export default OutLook;

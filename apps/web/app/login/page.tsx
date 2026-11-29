"use client";

import { useState } from "react";

export default function LoginPage() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const response = await fetch(`${apiUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
      });
      const body = await response.json();
      if (!response.ok) setMessage(body.error?.message || "Sign-in failed");
      else {
        localStorage.setItem("edusphere_token", body.data.token);
        setMessage(`Signed in as ${body.data.user.name}`);
      }
    } catch {
      setMessage("Unable to reach the API. Check that the service is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="simplePage">
      <form className="courseCard" onSubmit={submit} aria-describedby="login-message">
        <h1>Sign in</h1>
        <label>Email<input name="email" type="email" required defaultValue="learner@edusphere.local" /></label>
        <label>Password<input name="password" type="password" required defaultValue="Learner123!" /></label>
        <button className="button" type="submit" disabled={loading}>{loading ? "Signing in..." : "Continue"}</button>
        <p id="login-message" role="status">{message}</p>
      </form>
      <style>{`form label {display:block;margin:18px 0} form input {width:100%;padding:12px;margin-top:6px;border:1px solid var(--line);border-radius:8px}`}</style>
    </main>
  );
}

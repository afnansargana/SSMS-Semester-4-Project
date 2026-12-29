// Ye file login, signup, password reset aur forgot password pages ko handle karti hai.
import { useState } from "react";
import {
  Link,
  useNavigate,
  Navigate,
  useLocation,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import axios from "axios";
import {
  getUser,
  saveUser,
  errorText,
} from "../lib/auth";
import { Eye, EyeOff } from "lucide-react";
const email = z
    .string()
    .email("Enter a valid email"),
  password = z
    .string()
    .min(8, "Use at least 8 characters");
const schemas = {
  login: z.object({ email, password }),
  signup: z.object({
    fullName: z
      .string()
      .min(2, "Enter your name"),
    email,
    password,
  }),
  forgot: z.object({ email }),
  reset: z.object({ password }),
};
// Ye component authentication ke tamam forms ke liye common UI aur submit logic rakhta hai.
function Shell({
  title,
  kind,
  action,
  fields,
  children,
}) {
  const nav = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const user = getUser();
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas[kind]),
  });
  // Reset password ke ilawa logged-in user ko dobara auth page par jane nahi deta.
  if (user && kind !== "reset") {
    return (
      <Navigate
        to={
          location.state?.from?.pathname || "/"
        }
        replace
      />
    );
  }

  // Form submit hote hi data backend ko bheja jata hai.
  const submit = async (values) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await axios.post(
        action,
        values,
      );
      if (kind === "login") {
        saveUser(res.data.user, res.data.token);
        nav(
          res.data.user.role === "admin"
            ? location.state?.from?.pathname ||
                "/admin"
            : "/",
        );
        return;
      }
      if (kind === "signup")
        localStorage.setItem(
          "ssms_token",
          res.data.token,
        );
      if (kind === "reset") {
        nav("/login");
        return;
      }
      setMessage(res.data.message);
    } catch (err) {
      setError(errorText(err));
    }
    setLoading(false);
  };
  const label = {
    fullName: "Full name",
    email: "Email",
    password: "Password",
  };
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form
        onSubmit={handleSubmit(submit)}
        className="glass w-full max-w-md p-8 space-y-4"
      >
        <h1 className="text-2xl font-bold">
          {title}
        </h1>
        {fields.map((f) => (
          <div key={f}>
            <label
              className="text-sm text-slate-300"
              htmlFor={f}
            >
              {label[f]}
            </label>
            <div className="relative">
              <input
                id={f}
                className="inp mt-1"
                type={
                  f === "password" && !show
                    ? "password"
                    : f === "email"
                      ? "email"
                      : "text"
                }
                autoComplete={
                  f === "password"
                    ? "current-password"
                    : f
                }
                {...register(f)}
              />
              {f === "password" && (
                <button
                  type="button"
                  aria-label="Show or hide password"
                  className="absolute right-2 top-3 text-slate-400"
                  onClick={() => setShow(!show)}
                >
                  {show ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              )}
            </div>
            {errors[f] && (
              <p className="text-xs text-rose-400 mt-1">
                {errors[f].message}
              </p>
            )}
          </div>
        ))}
        {error && (
          <p
            className="text-sm text-rose-400"
            role="alert"
          >
            {error}
          </p>
        )}
        {message && (
          <p className="text-sm text-emerald-300">
            {message}
          </p>
        )}
        <button
          className="btn w-full"
          disabled={loading}
        >
          {loading ? "Working…" : title}
        </button>
        <div
          className="text-sm text-slate-400 flex justify-between"
          onClick={() => {
            setError(null);
            setMessage(null);
          }}
        >
          {children}
        </div>
      </form>
    </div>
  );
}
export const Login = () => (
  <Shell
    kind="login"
    title="Log in"
    action="/auth/login"
    fields={["email", "password"]}
  >
    <Link to="/">Back to dashboard</Link>
    <Link to="/admin">Admin panel</Link>
    <Link to="/signup">Create an account</Link>
    <Link to="/forgot-password">
      Forgot password?
    </Link>
  </Shell>
);
export const Signup = () => (
  <Shell
    kind="signup"
    title="Sign up"
    action="/auth/signup"
    fields={["fullName", "email", "password"]}
  >
    <Link to="/login">
      Already registered? Log in
    </Link>
  </Shell>
);
export const Forgot = () => (
  <Shell
    kind="forgot"
    title="Send reset link"
    action="/auth/forgot-password"
    fields={["email"]}
  >
    <Link to="/login">Back to log in</Link>
  </Shell>
);
export const Reset = () => (
  <Shell
    kind="reset"
    title="Set new password"
    action="/auth/reset-password"
    fields={["password"]}
  >
    <Link to="/login">Back to log in</Link>
  </Shell>
);

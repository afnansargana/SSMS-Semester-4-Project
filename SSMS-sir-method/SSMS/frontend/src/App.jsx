import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import axios from "axios";
import Background from "./components/Background";
import {
  saveUser,
  removeUser,
} from "./lib/auth";

// App start hote hi check karta hai ke login abhi valid hai ya nahi
export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("ssms_token")) {
      removeUser();
      setReady(true);
      return;
    }
    axios
      .get("/auth/me")
      .then((res) => saveUser(res.data.user))
      .catch(() => removeUser())
      .finally(() => setReady(true));
  }, []);

  return (
    <>
      <Background />
      <div className="relative z-10">
        {ready ? (
          <Outlet />
        ) : (
          <div className="min-h-screen grid place-items-center text-cyan-300">
            Loading…
          </div>
        )}
      </div>
    </>
  );
}

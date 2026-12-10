import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("ams_token"));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function hydrate() {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await authApi.getMe();
        setUser(data.user);
        localStorage.setItem("ams_user", JSON.stringify(data.user));
      } catch {
        localStorage.removeItem("ams_token");
        localStorage.removeItem("ams_user");
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    hydrate();
  }, [token]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    const handleForbidden = () => {
      authApi
        .getMe()
        .then((data) => {
          setUser(data.user);
          localStorage.setItem("ams_user", JSON.stringify(data.user));
        })
        .catch(() => {});
    };
    window.addEventListener("ams:unauthorized", handleUnauthorized);
    window.addEventListener("ams:forbidden", handleForbidden);
    return () => {
      window.removeEventListener("ams:unauthorized", handleUnauthorized);
      window.removeEventListener("ams:forbidden", handleForbidden);
    };
  }, []);

  async function login(credentials) {
    const data = await authApi.login(credentials);
    localStorage.setItem("ams_token", data.token);
    localStorage.setItem("ams_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(details) {
    const data = await authApi.register(details);
    localStorage.setItem("ams_token", data.token);
    localStorage.setItem("ams_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem("ams_token");
    localStorage.removeItem("ams_user");
    setToken(null);
    setUser(null);
  }

  async function refreshUser() {
    const data = await authApi.getMe();
    setUser(data.user);
    localStorage.setItem("ams_user", JSON.stringify(data.user));
    return data.user;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

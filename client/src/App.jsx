import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import Amenities from "./pages/Amenities";
import Announcements from "./pages/Announcements";
import Apartments from "./pages/Apartments";
import Bills from "./pages/Bills";
import Complaints from "./pages/Complaints";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import StatusPage from "./pages/StatusPage";
import Users from "./pages/Users";
import Visitors from "./pages/Visitors";

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/unauthorized" element={<StatusPage statusCode={401} />} />
            <Route path="/forbidden" element={<StatusPage statusCode={403} />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="/apartments" element={<Apartments />} />
              <Route path="/complaints" element={<Complaints />} />
              <Route
                path="/bills"
                element={
                  <ProtectedRoute roles={["admin", "resident"]}>
                    <Bills />
                  </ProtectedRoute>
                }
              />
              <Route path="/visitors" element={<Visitors />} />
              <Route path="/amenities" element={<Amenities />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <Users />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<StatusPage statusCode={404} />} />
            </Route>

            <Route path="*" element={<StatusPage statusCode={404} />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

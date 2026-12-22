import { Navigate, createBrowserRouter } from "react-router";
import { RequireAuth } from "./components/RequireAuth";
import { AppShell } from "./layouts/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { BusinessDirectoryPage } from "./pages/BusinessDirectoryPage";
import { BusinessCreatePage } from "./pages/BusinessCreatePage";
import { BusinessEditPage } from "./pages/BusinessEditPage";
import { LandingPage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SignInPage } from "./pages/SignInPage";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "sign-in", element: <SignInPage /> },
      { path: "auth", element: <Navigate to="/sign-in" replace /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "businesses", element: <BusinessDirectoryPage /> },
          { path: "dashboard", element: <DashboardPage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "businesses/new", element: <BusinessCreatePage /> },
          { path: "businesses/:businessId/edit", element: <BusinessEditPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

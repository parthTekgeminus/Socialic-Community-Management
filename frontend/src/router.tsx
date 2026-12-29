import { Navigate, createBrowserRouter } from "react-router";
import { RequireAuth } from "./components/RequireAuth";
import { AppShell } from "./layouts/AppShell";
import { BusinessDirectoryPage } from "./pages/BusinessDirectoryPage";
import { BusinessCreatePage } from "./pages/BusinessCreatePage";
import { BusinessEditPage } from "./pages/BusinessEditPage";
import { GetStartedPage } from "./pages/GetStartedPage";
import { HomePage } from "./pages/HomePage"
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SignInPage } from "./pages/SignInPage";
import { BusinessPage } from "./pages/BusinessPage";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "get-started", element: <GetStartedPage /> },
      { path: "sign-in", element: <SignInPage /> },
      { path: "auth", element: <Navigate to="/sign-in" replace /> },
      { path: "businesses/:businessId", element: <BusinessPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "businesses", element: <BusinessDirectoryPage /> },
          {
            path: "contacts",
            element: <Navigate to="/profile?tab=contacts" replace />,
          },
          { path: "dashboard", element: <Navigate to="/" replace /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "businesses/new", element: <BusinessCreatePage /> },
          {
            path: "businesses/:businessId/edit",
            element: <BusinessEditPage />,
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

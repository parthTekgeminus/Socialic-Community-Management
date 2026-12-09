import { createBrowserRouter, type RouteObject } from "react-router";
import { RequireAuth } from "./components/RequireAuth";
import { AppShell } from "./layouts/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { BusinessDirectoryPage } from "./pages/BusinessDirectoryPage";
import { BusinessCreatePage } from "./pages/BusinessCreatePage";
import { LandingPage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SignInPage } from "./pages/SignInPage";

// Developer tools: loaded only in development builds.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "themes",
        lazy: async () => ({
          Component: (await import("./pages/ThemesPage")).ThemesPage,
        }),
      },
      {
        path: "status",
        lazy: async () => ({
          Component: (await import("./pages/StatusPage")).StatusPage,
        }),
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "businesses", element: <BusinessDirectoryPage /> },
      { path: "sign-in", element: <SignInPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "dashboard", element: <DashboardPage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "businesses/new", element: <BusinessCreatePage /> },
        ],
      },
      ...devRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

import { Navigate, createBrowserRouter } from "react-router";
import { RequireAuth } from "./components/RequireAuth";
import { AppShell } from "./layouts/AppShell";
import { BusinessDirectoryPage } from "./pages/BusinessDirectoryPage";
import { BusinessCreatePage } from "./pages/BusinessCreatePage";
import { BusinessEditPage } from "./pages/BusinessEditPage";
import { GetStartedPage } from "./pages/GetStartedPage";
import { CommunitySettingsPage } from "./pages/CommunitySettingsPage";
import { ContactsPage } from "./pages/ContactsPage";
import { HomePage } from "./pages/HomePage";
import { MembersPage } from "./pages/MembersPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { MyCardPage } from "./pages/MyCardPage";
import { MyDetailsPage } from "./pages/MyDetailsPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SignInPage } from "./pages/SignInPage";
import { BusinessPage } from "./pages/BusinessPage";
import { WelcomePage } from "./pages/WelcomePage";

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
          { path: "welcome", element: <WelcomePage /> },
          { path: "businesses", element: <BusinessDirectoryPage /> },
          { path: "review", element: <ReviewPage /> },
          { path: "settings", element: <CommunitySettingsPage /> },
          { path: "members", element: <MembersPage /> },
          { path: "contacts", element: <ContactsPage /> },
          { path: "dashboard", element: <Navigate to="/" replace /> },
          { path: "profile", element: <MyCardPage /> },
          { path: "profile/details", element: <MyDetailsPage /> },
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

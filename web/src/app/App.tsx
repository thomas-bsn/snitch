import { MembersTab } from "./admin/members/MembersTab";
import { SignupsTab } from "./admin/members/SignupsTab";
import { NotificationWebhookTab } from "./admin/notifications/NotificationWebhookTab";
import { PersonLinksTab } from "./admin/members/PersonLinksTab";
import { ExportsTab } from "./admin/members/ExportsTab";
import { VoiceTab } from "./admin/voice/VoiceTab";
import { BenchmarkRunPage } from "./admin/benchmark/BenchmarkRunPage";
import { BenchmarkResultsPage } from "./admin/benchmark/BenchmarkResultsPage";
import { VocabularyTab } from "./admin/transcription/VocabularyTab";
import { TranscriptionTab } from "./admin/transcription/TranscriptionTab";
import { Fragment } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { MetadataTab } from "./admin/metadata/MetadataSettings";
import { AdminIndex, AdminLayout } from "./admin/AdminLayout";
import { FoldersTab } from "./admin/folders/FoldersTab";
import { QueuePage } from "./admin/queue/QueuePage";
import { SemanticTab } from "./admin/semantic/SemanticTab";
import { WorkersTab } from "./admin/workers/WorkersTab";
import { WorkerUpdatesTab } from "./admin/workers/WorkerUpdatesTab";
import { useServerUnreachable } from "./api/connection";
import { I18nProvider } from "./i18n";
import { Forbidden, NotFound } from "./pages/pages";
import { isAdministrator } from "./roles";
import { AccountPage } from "./screens/account/AccountPage";
import {
  ConnectionLost,
  ConnectionNotice,
  Splash,
} from "./screens/ConnectionLost";
import { ClipPage } from "./library/ClipPage";
import { ImportPage } from "./import/ImportPage";
import { LibraryPage } from "./library/LibraryPage";
import { LoginPage } from "./screens/LoginPage";
import { RegisterPage } from "./screens/RegisterPage";
import { SessionProvider, useSession } from "./session";
import { SetupWizard } from "./setup/SetupWizard";
import { AppShell } from "./shell/AppShell";
import { MorePage } from "./shell/MorePage";
import { GroupsTab } from "./people/GroupsTab";
import { PeopleLayout } from "./people/PeopleLayout";
import { PersonDirectory } from "./people/PersonDirectory";
import { VerificationTab } from "./people/VerificationTab";
import { NotificationsPage } from "./notifications/NotificationsPage";
import { SearchPage } from "./search/SearchPage";
import { ThemeProvider } from "./theme";

/** Screens that need a signed-in person; others are sent to the sign-in screen. */
function RequireSession() {
  const { user } = useSession();
  const location = useLocation();
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  // Another account found after a reconnection starts afresh, without the screens of this one.
  return (
    <Fragment key={user.id}>
      <Outlet />
    </Fragment>
  );
}

/** Administration screens: reserved to administrators. */
function RequireAdministrator() {
  const { user } = useSession();
  if (!user || !isAdministrator(user)) return <Forbidden />;
  return <Outlet />;
}

/** The root address: where the Discord return also lands, with its notice. */
function Home() {
  const { user } = useSession();
  const { search } = useLocation();
  return <Navigate to={`${user ? "/library" : "/login"}${search}`} replace />;
}

function Routing() {
  const { phase, setup, reload } = useSession();
  const unreachable = useServerUnreachable();

  if (phase === "failed") {
    return <ConnectionLost onRetry={() => void reload()} />;
  }
  if (phase === "loading") return <Splash />;
  return (
    <>
      {unreachable && <ConnectionNotice onRetry={reload} />}
      {setup && !setup.initialized ? <SetupWizard /> : <Screens />}
    </>
  );
}

function Screens() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route element={<RequireSession />}>
        <Route element={<RequireAdministrator />}>
          <Route path="setup" element={<SetupWizard />} />
        </Route>
        <Route element={<AppShell />}>
          <Route path="library" element={<LibraryPage />} />
          <Route path="clips/:id" element={<ClipPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="people" element={<PeopleLayout />}>
            <Route path=":id?" element={<PersonDirectory />} />
            <Route path="verification" element={<VerificationTab />} />
            <Route path="groups" element={<GroupsTab />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="account/*" element={<AccountPage />} />
          <Route element={<RequireAdministrator />}>
            <Route path="queue" element={<QueuePage />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminIndex />} />
              <Route path="users" element={<MembersTab />} />
              <Route path="users/signups" element={<SignupsTab />} />
              <Route path="users/person-links" element={<PersonLinksTab />} />
              <Route path="exports" element={<ExportsTab />} />
              <Route
                path="notifications"
                element={<NotificationWebhookTab />}
              />
              <Route path="workers" element={<WorkersTab />} />
              <Route path="worker-updates" element={<WorkerUpdatesTab />} />
              <Route path="queue" element={<Navigate to="/queue" replace />} />
              <Route path="folders" element={<FoldersTab />} />
              <Route path="metadata" element={<MetadataTab />} />
              <Route path="semantic" element={<SemanticTab />} />
              <Route path="workers/:id" element={<WorkersTab />} />
              <Route path="voice" element={<VoiceTab />} />
              <Route path="benchmark" element={<BenchmarkRunPage />} />
              <Route
                path="benchmark/results"
                element={<BenchmarkResultsPage />}
              />
              <Route path="transcription" element={<TranscriptionTab />} />
              <Route
                path="transcription/vocabulary"
                element={<VocabularyTab />}
              />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <SessionProvider>
          <BrowserRouter>
            <Routing />
          </BrowserRouter>
        </SessionProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

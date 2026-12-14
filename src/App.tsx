import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import AuthPage from "./pages/AuthPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ParentDashboard from "./pages/ParentDashboard";
import DocumentCenter from "./pages/DocumentCenter";
import QuizPage from "./pages/QuizPage";
import BattlePage from "./pages/BattlePage";
import RankingsPage from "./pages/RankingsPage";
import PlayerProfilePage from "./pages/PlayerProfilePage";
import TeacherClasses from "./pages/TeacherClasses";
import StudentClasses from "./pages/StudentClasses";
import StudentAssignments from "./pages/StudentAssignments";
import AdminClasses from "./pages/AdminClasses";
import SuperAdminSchools from "./pages/SuperAdminSchools";
import SchoolAdminDashboard from "./pages/SchoolAdminDashboard";
import ImmersiveIndex from "./pages/ImmersiveIndex";
import ImmersiveChapterView from "./pages/ImmersiveChapterView";
import TeacherImmersive from "./pages/TeacherImmersive";
import ImmersiveChapterEdit from "./pages/ImmersiveChapterEdit";
import AdminTestAccounts from "./pages/AdminTestAccounts";
import LabSandbox from "./pages/LabSandbox";
import StudentWorkspace from "./pages/StudentWorkspace";
import KnowledgeHub from "./pages/KnowledgeHub";
import KnowledgeModule from "./pages/KnowledgeModule";
import TeacherKnowledge from "./pages/TeacherKnowledge";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <LanguageProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/lab-sandbox" element={<ProtectedRoute><LabSandbox /></ProtectedRoute>} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/student" element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />
              <Route path="/student/workspace" element={<ProtectedRoute><StudentWorkspace /></ProtectedRoute>} />
              <Route path="/student/workspace/:threadId" element={<ProtectedRoute><StudentWorkspace /></ProtectedRoute>} />
              <Route path="/student/knowledge" element={<ProtectedRoute><KnowledgeHub /></ProtectedRoute>} />
              <Route path="/student/knowledge/:subjectId" element={<ProtectedRoute><KnowledgeModule /></ProtectedRoute>} />
              <Route path="/student/documents" element={<ProtectedRoute><DocumentCenter /></ProtectedRoute>} />
              <Route path="/student/quiz" element={<ProtectedRoute><QuizPage /></ProtectedRoute>} />
              <Route path="/student/battle" element={<ProtectedRoute><BattlePage /></ProtectedRoute>} />
              <Route path="/student/rankings" element={<ProtectedRoute><RankingsPage /></ProtectedRoute>} />
              <Route path="/student/player/:id" element={<ProtectedRoute><PlayerProfilePage /></ProtectedRoute>} />
              <Route path="/student/classes" element={<ProtectedRoute><StudentClasses /></ProtectedRoute>} />
              <Route path="/student/assignments" element={<ProtectedRoute><StudentAssignments /></ProtectedRoute>} />
              <Route path="/student/immersive" element={<ProtectedRoute><ImmersiveIndex /></ProtectedRoute>} />
              <Route path="/student/immersive/:subjectId/:chapterId" element={<ProtectedRoute><ImmersiveChapterView /></ProtectedRoute>} />
              <Route path="/teacher/immersive" element={<ProtectedRoute><TeacherImmersive /></ProtectedRoute>} />
              <Route path="/teacher/immersive/:chapterId/edit" element={<ProtectedRoute><ImmersiveChapterEdit /></ProtectedRoute>} />
              <Route path="/teacher" element={<ProtectedRoute><TeacherDashboard /></ProtectedRoute>} />
              <Route path="/teacher/classes" element={<ProtectedRoute><TeacherClasses /></ProtectedRoute>} />
              <Route path="/teacher/knowledge" element={<ProtectedRoute><TeacherKnowledge /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/classes" element={<ProtectedRoute><AdminClasses /></ProtectedRoute>} />
              <Route path="/admin/schools" element={<ProtectedRoute><SuperAdminSchools /></ProtectedRoute>} />
              <Route path="/admin/test-accounts" element={<ProtectedRoute><AdminTestAccounts /></ProtectedRoute>} />
              <Route path="/school-admin" element={<ProtectedRoute><SchoolAdminDashboard /></ProtectedRoute>} />
              <Route path="/parent" element={<ProtectedRoute><ParentDashboard /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

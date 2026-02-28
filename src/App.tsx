import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { TestProvider } from './context/TestContext';
import { AuthProvider } from './context/AuthContext';
import { ResultProvider } from './context/ResultContext';
import ProtectedRoute from './components/Auth/ProtectedRoute';

import Dashboard from './pages/Dashboard';
import Progress from './pages/Progress';
import TestRoom from './pages/TestRoom';
import AdminDashboard from './pages/admin/AdminDashboard';
import TestEditor from './pages/admin/TestEditor';
import AdminTestResults from './pages/admin/AdminTestResults';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import './index.css';

function App() {
    return (
        <Router>
            <ThemeProvider>
                <AuthProvider>
                    <TestProvider>
                        <ResultProvider>
                            <Routes>
                                {/* Public Auth Routes */}
                                <Route path="/login" element={<Login />} />
                                <Route path="/signup" element={<Signup />} />

                                {/* Protected Student Routes */}
                                <Route
                                    path="/"
                                    element={
                                        <ProtectedRoute requiredRole="student">
                                            <Dashboard />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route
                                    path="/test/:testId"
                                    element={
                                        <ProtectedRoute requiredRole="student">
                                            <TestRoom />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route
                                    path="/progress"
                                    element={
                                        <ProtectedRoute requiredRole="student">
                                            <Progress />
                                        </ProtectedRoute>
                                    }
                                />

                                {/* Protected Admin Routes */}
                                <Route
                                    path="/admin"
                                    element={
                                        <ProtectedRoute requiredRole="admin">
                                            <AdminDashboard />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route
                                    path="/admin/test/:testId"
                                    element={
                                        <ProtectedRoute requiredRole="admin">
                                            <TestEditor />
                                        </ProtectedRoute>
                                    }
                                />
                                <Route
                                    path="/admin/test/:testId/results"
                                    element={
                                        <ProtectedRoute requiredRole="admin">
                                            <AdminTestResults />
                                        </ProtectedRoute>
                                    }
                                />

                                {/* Fallback */}
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </ResultProvider>
                    </TestProvider>
                </AuthProvider>
            </ThemeProvider>
        </Router>
    );
}

export default App;

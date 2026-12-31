import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout.jsx';
import Home from './Home.jsx';
import About from './About.jsx';
import Graphvis from './GraphVis/Graphvis.jsx';
import Signup from './auth/SignUp.jsx';
import Login from './auth/LoginPage.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import ScriptsHome from './scripts/ScriptsHome.jsx';
import ScriptEditor from './scripts/ScriptEditor.jsx';
import ShareAccess from './scripts/ShareAccess.jsx';


function App() {
  const { isAuthed } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to={isAuthed ? '/scripts' : '/login'} replace />} />
        <Route
          path="home"
          element={
            <RequireAuth>
              <Home />
            </RequireAuth>
          }
        />
        <Route
          path="home/:id"
          element={
            <RequireAuth>
              <Home />
            </RequireAuth>
          }
        />
        <Route path="about" element={<About />} />
        <Route
          path="graph"
          element={
            <RequireAuth>
              <Graphvis />
            </RequireAuth>
          }
        />
        <Route
          path="scripts"
          element={
            <RequireAuth>
              <ScriptsHome />
            </RequireAuth>
          }
        />
        <Route
          path="scripts/:id"
          element={
            <RequireAuth>
              <ScriptEditor />
            </RequireAuth>
          }
        />
        <Route path="share/script/:token" element={<ShareAccess />} />
        <Route path="signup" element={<Signup />} />
        <Route path="login" element={<Login />} />
        <Route path="*" element={<div className="p-4 text-red-500 font-bold">404: Not Found</div>} />
      </Route>
    </Routes>
  );
}

export default App;

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import FormsPage from "./pages/FormsPage";
import FormBuilderPage from "./pages/FormBuilderPage";
import FillFormPage from "./pages/FillFormPage";
import ResponsesPage from "./pages/ResponsesPage";
import ResponseDetailsPage from "./pages/ResponseDetailsPage";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />

        <div className="main-layout">
          <Header />

          <main className="page-content">
            <Routes>
              <Route path="/" element={<Navigate to="/forms" replace />} />
              <Route path="/forms" element={<FormsPage />} />
              <Route path="/forms/:id/builder" element={<FormBuilderPage />} />
              <Route path="/forms/:id/fill" element={<FillFormPage />} />
              <Route path="/responses" element={<ResponsesPage />} />
              <Route path="/responses/:id" element={<ResponseDetailsPage />} />
              <Route path="*" element={<Navigate to="/forms" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;

import "./App.css";
import { Route, BrowserRouter as Router, Routes, Navigate, useParams } from "react-router-dom";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import LandingPage from "./pages/landing";
import Authentication from "./pages/authentication";
import { AuthProvider } from "./contexts/AuthContext";
import VideoMeetComponent from "./pages/VideoMeet";
import HomeComponent from "./pages/home";
import History from "./pages/history";
import GuestPage from "./pages/guest";

const theme = createTheme({
  palette: { mode: "dark", primary: { main: "#ff9839" }, background: { default: "#07060f", paper: "#15132b" } },
  shape: { borderRadius: 10 },
  typography: { button: { textTransform: "none", fontWeight: 600 } },
});

function MeetingRoute() {
  const { url } = useParams();
  return /^\d{5}$/.test(url) ? <VideoMeetComponent /> : <Navigate to="/guest" replace />;
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="App">
        <Router>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<Authentication />} />
              <Route path="/home" element={<HomeComponent />} />
              <Route path="/history" element={<History />} />
              <Route path="/guest" element={<GuestPage />} />
              <Route path="/:url" element={<MeetingRoute />} />
            </Routes>
          </AuthProvider>
        </Router>
      </div>
    </ThemeProvider>
  );
}

export default App;
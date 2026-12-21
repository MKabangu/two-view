import { Routes, Route } from "react-router-dom";
import Trainer from "@/pages/Trainer";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Trainer />} />
      <Route path="*" element={<Trainer />} />
    </Routes>
  );
}

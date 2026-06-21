
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

// 💡 Global listener for uncaught module fetch errors
window.addEventListener('error', (e) => {
  if (e.message && (e.message.includes('Failed to fetch dynamically imported module') || e.message.includes('chunk'))) {
    console.log('New build detected, refreshing application...');
    window.location.reload();
  }
});

// 💡 Catch unhandled promise rejections for dynamic imports
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason && e.reason.name === 'ChunkLoadError' || (e.reason && e.reason.message && e.reason.message.includes('dynamically imported module'))) {
    console.log('Chunk load error caught, refreshing application...');
    window.location.reload();
  }
});

createRoot(document.getElementById("root")!).render(<App />);
  
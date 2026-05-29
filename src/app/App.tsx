import { RouterProvider } from "react-router";
import { router } from "./routes";
import { LangProvider } from "./components/LanguageContext";
import { CapturedConfigsProvider } from "./components/CapturedConfigsContext";

export default function App() {
  return (
    <LangProvider>
      <CapturedConfigsProvider>
        <RouterProvider router={router} />
      </CapturedConfigsProvider>
    </LangProvider>
  );
}
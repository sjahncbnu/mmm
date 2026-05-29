import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Landing } from "./pages/Landing";
import { Module1 } from "./pages/Module1";
import { Module2 } from "./pages/Module2";
import { Module3 } from "./pages/Module3";
import { Module4 } from "./pages/Module4";
import { Module5 } from "./pages/Module5";
import { Module6 } from "./pages/Module6";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Landing },
      { path: "module/1", Component: Module1 },
      { path: "module/2", Component: Module2 },
      { path: "module/3", Component: Module3 },
      { path: "module/4", Component: Module4 },
      { path: "module/5", Component: Module5 },
      { path: "module/6", Component: Module6 },
    ],
  },
]);

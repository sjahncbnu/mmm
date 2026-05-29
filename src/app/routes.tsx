import { createHashRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Landing } from "./pages/Landing";
import { Module2 } from "./pages/Module2";
import { Module3 } from "./pages/Module3";

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Landing },
      { path: "module/2", Component: Module2 },
      { path: "module/3", Component: Module3 },
    ],
  },
]);

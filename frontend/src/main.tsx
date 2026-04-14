import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";

const router = createBrowserRouter([
  {
    path: "/",
    element: <div>Hello world!</div>,
  },
  {
    path:"dashboard",
    element: <div>Dashboard</div>
  },
  {
    path:"login",
    element: <div>Login</div>
  },
  {
    path:"register",
    element: <div>Register</div>
  },
  {
    path:"create",
    element: <div>Create</div>
  },
  {
    path:"edit",
    element: <div>Edit</div>
  },
]);


createRoot(document.getElementById('root')!).render(
  <StrictMode>
     <RouterProvider router={router} />
  </StrictMode>,
)

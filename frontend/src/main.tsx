import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, ConfigProvider, Space,App as AntdApp } from 'antd';
import App from './App.tsx'
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
import Login from './login/index.tsx';
import Register from './register/index.tsx';
import Landing from './landing/index.tsx';
import Dashboard from './dashboard/index.tsx';
import Edit from './edit/index.tsx';



const router = createBrowserRouter([
  {
    path: "/",  
    element: <Landing />,
  },
  {
    path:"dashboard",
    element: <Dashboard/>
  },
  {
    path:"login",
    element: <Login />
  },
  {
    path:"register",
    element: <Register/>
  },
  {
    path:"create",
    element: <div>Create</div>
  },
  {
    path:"edit/:presentationId",
    element: <Edit/>
  },
]);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={{ token: { colorPrimary: '#faad14' } }}>
      <AntdApp>
        <RouterProvider router={router} />
      </AntdApp>
    </ConfigProvider>
  </StrictMode>
);
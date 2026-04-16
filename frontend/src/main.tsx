import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, ConfigProvider, Space } from 'antd';
import './index.css'
import App from './App.tsx'
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
import Login from './login/index.tsx';
import Register from './register/index.tsx';
import Landing from './landing/index.tsx';

const router = createBrowserRouter([
  {
    path: "/",  
    element: <Landing />,
  },
  {
    path:"dashboard",
    element: <div>Dashboard</div>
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
    path:"edit",
    element: <div>Edit</div>
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <ConfigProvider
    theme={{
      token: {
        // Seed Token, affects wide range
        colorPrimary: '#faad14',
        borderRadius: 2,

        // Derived token, affects narrow range
        colorBgContainer: '#f6ffed',
      },
    }}
  >
    <RouterProvider router={router} />
  </ConfigProvider>
  </StrictMode>,
) 

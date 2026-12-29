import { Outlet } from "react-router-dom";
import Layout from "./Layout";

export default function Shell() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

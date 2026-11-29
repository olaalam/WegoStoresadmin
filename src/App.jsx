import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";

import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";

// Pages folders visible in src/pages
import Addresses from "@/pages/addresses/AddressesList";
import Addresses from "@/pages/addresses/AddressForm";
import Admins from "@/pages/admins/AdminForm";
import Admins from "@/pages/admins/AdminsList";
import Attributes from "@/pages/attributes/AttributeForm";
import Attributes from "@/pages/attributes/AttributesList";
import Brands from "@/pages/brands/BrandsList";
import Brands from "@/pages/brands/BrandForm";
import Categories from "@/pages/categories/CategoriesList";
import Categories from "@/pages/categories/CategoryForm";
import Cities from "@/pages/cities/CitiesList";
import Cities from "@/pages/cities/CityForm";
import Customers from "@/pages/customers/CustomerForm";
import Customers from "@/pages/customers/CustomersList";
import Languages from "@/pages/languages/LanguageForm";
import Languages from "@/pages/languages/LanguagesList";
import Products from "@/pages/products";
import Roles from "@/pages/roles";
import Staff from "@/pages/staff";
import Zones from "@/pages/zones";
import Store from "@/pages/store";

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />

          {/* Addresses */}
          <Route path="/addresses" element={<Addresses />} />
          <Route path="/addresses/add" element={<Addresses />} />
          <Route path="/addresses/edit/:id" element={<Addresses />} />

          {/* Admins */}
          <Route path="/admins" element={<Admins />} />
          <Route path="/admins/add" element={<Admins />} />
          <Route path="/admins/edit/:id" element={<Admins />} />

          {/* Attributes */}
          <Route path="/attributes" element={<Attributes />} />
          <Route path="/attributes/add" element={<Attributes />} />
          <Route path="/attributes/edit/:id" element={<Attributes />} />

          {/* Brands */}
          <Route path="/brands" element={<Brands />} />
          <Route path="/brands/add" element={<Brands />} />
          <Route path="/brands/edit/:id" element={<Brands />} />

          {/* Categories */}
          <Route path="/categories" element={<Categories />} />
          <Route path="/categories/add" element={<Categories />} />
          <Route path="/categories/edit/:id" element={<Categories />} />

          {/* Cities */}
          <Route path="/cities" element={<Cities />} />
          <Route path="/cities/add" element={<Cities />} />
          <Route path="/cities/edit/:id" element={<Cities />} />

          {/* Customers */}
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/add" element={<Customers />} />
          <Route path="/customers/edit/:id" element={<Customers />} />

          {/* Languages */}
          <Route path="/languages" element={<Languages />} />
          <Route path="/languages/add" element={<Languages />} />
          <Route path="/languages/edit/:id" element={<Languages />} />

          {/* Products */}
          <Route path="/products" element={<Products />} />
          <Route path="/products/add" element={<Products />} />
          <Route path="/products/edit/:id" element={<Products />} />

          {/* Roles */}
          <Route path="/roles" element={<Roles />} />
          <Route path="/roles/add" element={<Roles />} />
          <Route path="/roles/edit/:id" element={<Roles />} />

          {/* Staff */}
          <Route path="/staff" element={<Staff />} />
          <Route path="/staff/add" element={<Staff />} />
          <Route path="/staff/edit/:id" element={<Staff />} />

          {/* Zones */}
          <Route path="/zones" element={<Zones />} />
          <Route path="/zones/add" element={<Zones />} />
          <Route path="/zones/edit/:id" element={<Zones />} />

          {/* Store */}
          <Route path="/store" element={<Store />} />
          <Route path="/store/add" element={<Store />} />
          <Route path="/store/edit/:id" element={<Store />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
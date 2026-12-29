import { Navigate, Route, Routes } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nProvider";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import PermissionRoute from "@/components/PermissionRoute";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import ModulesHome from "@/pages/ModulesHome";
import OrdersList from "@/pages/orders/OrdersList";
import OrderDetail from "@/pages/orders/OrderDetail";
import AdminsList from "@/pages/admins/AdminsList";
import AdminForm from "@/pages/admins/AdminForm";
import RolesList from "@/pages/roles/RolesList";
import RoleForm from "@/pages/roles/RoleForm";
import StaffList from "@/pages/staff/StaffList";
import StaffForm from "@/pages/staff/StaffForm";
import LanguagesList from "@/pages/languages/LanguagesList";
import LanguageForm from "@/pages/languages/LanguageForm";
import CustomersList from "@/pages/customers/CustomersList";
import CustomerForm from "@/pages/customers/CustomerForm";
import CustomerGroupsList from "@/pages/customer-groups/CustomerGroupsList";
import CustomerGroupForm from "@/pages/customer-groups/CustomerGroupForm";
import AddressesList from "@/pages/addresses/AddressesList";
import AddressForm from "@/pages/addresses/AddressForm";
import CitiesList from "@/pages/cities/CitiesList";
import CityForm from "@/pages/cities/CityForm";
import ZonesList from "@/pages/zones/ZonesList";
import ZoneForm from "@/pages/zones/ZoneForm";
import CategoriesList from "@/pages/categories/CategoriesList";
import CategoryForm from "@/pages/categories/CategoryForm";
import SubCategoriesList from "@/pages/SubCategory/SubCategory";
import SubCategoryForm from "@/pages/SubCategory/SubCategoryForm";
import BrandsList from "@/pages/brands/BrandsList";
import BrandForm from "@/pages/brands/BrandForm";
import AttributesList from "@/pages/attributes/AttributesList";
import AttributeForm from "@/pages/attributes/AttributeForm";
import ProductsList from "@/pages/products/ProductsList";
import ProductForm from "@/pages/products/ProductForm";
import TaxesList from "@/pages/taxes/TaxesList";
import TaxForm from "@/pages/taxes/TaxForm";
import DiscountsList from "@/pages/discounts/DiscountsList";
import DiscountForm from "@/pages/discounts/DiscountForm";
import FlashDiscountsList from "@/pages/flash-discounts/FlashDiscountsList";
import FlashDiscountForm from "@/pages/flash-discounts/FlashDiscountForm";
import WarrantiesList from "@/pages/warranties/WarrantiesList";
import WarrantyForm from "@/pages/warranties/WarrantyForm";
import PopupsList from "@/pages/popups/PopupsList";
import PopupForm from "@/pages/popups/PopupForm";
import PaymentMethodsList from "@/pages/payment-methods/PaymentMethodsList";
import PaymentMethodForm from "@/pages/payment-methods/PaymentMethodForm";
import PaymentGateways from "@/pages/payment-gateways/PaymentGateways";
import CashSettings from "@/pages/cash/CashSettings";
import CashAdd from "@/pages/cash/CashAdd";
import BoostaSettings from "@/pages/shipping/BoostaSettings";
import UpgradePackage from "@/pages/UpgradePackage";
import ThemesSettings from "@/pages/themes/ThemesSettings";
import ThemeSections from "@/pages/sections/ThemeSections";
import ContactsList from "@/pages/contacts/ContactsList";
import CustomDomains from "@/pages/custom-domains/CustomDomains";
import StoreSettings from "@/pages/StoreSettings";
import OAuthSettings from "@/pages/oauth/OAuthSettings";
import BulkApply from "@/pages/BulkApply";
import SalesOverviewReport from "@/pages/reports/SalesOverviewReport";
import ProductSalesReport from "@/pages/reports/ProductSalesReport";
import PaymentMethodSalesReport from "@/pages/reports/PaymentMethodSalesReport";
import BundlesList from "@/pages/bundles/BundlesList";
import BundleForm from "@/pages/bundles/BundleForm";
import Sections from "./pages/sections/SectionsPage";
import SectionsAdd from "./pages/sections/SectionsAdd";
import TrackingPixels from "@/pages/settings/TrackingPixels";
import RefundsList from "@/pages/refunds/RefundsList";
import RefundDetail from "@/pages/refunds/RefundDetail";
import ColorValues from "@/pages/attributes/ColorValues";
import MeasurementPoints from "@/pages/size-charts/MeasurementPoints";
import MeasurementPointForm from "@/pages/size-charts/MeasurementPointForm";
import SizeChartsList from "@/pages/size-charts/SizeChartsList";
import SizeChartForm from "@/pages/size-charts/SizeChartForm";
import SmtpSettings from "@/pages/settings/SmtpSettings";
import MetaAds from "@/pages/settings/MetaAds";
import CustomLabelsList from "@/pages/custom-labels/CustomLabelsList";
import CustomLabelForm from "@/pages/custom-labels/CustomLabelForm";
import ProductStockReport from "@/pages/reports/ProductStockReport";
import Branches from "./pages/branches/Branches";
import BranchesAdd from "./pages/branches/BranchesAdd";
import Warehouse from "./pages/Warehouse/Warehouse";
import WarehouseAdd from "./pages/Warehouse/WarehouseAdd";
import Financial from "./pages/financial/Financial";
import FinancialAdd from "./pages/financial/FinancialAdd";
import Supplier from "./pages/supplier/Supplier";
import SupplierAdd from "./pages/supplier/SupplierAdd";
import POS from "./pages/POS/POS";
import POSAdd from "./pages/POS/POSAdd";
import Shift from "./pages/shift/Shift";
import ShiftAdd from "./pages/shift/ShiftAdd";
import CashierAdd from "./pages/cashier/CashierAdd";
import Cashier from "./pages/cashier/Cashier";
import CashierShifts from "./pages/cashier/CashierShifts";
import Unit from "./pages/Unit/Unit";
import UnitForm from "./pages/Unit/UnitAdd";
import LocationStock from "./pages/Warehouse/LocationStock";
import PosDiscountsList from "@/pages/pos-discounts/PosDiscountsList";
import PosDiscountForm from "@/pages/pos-discounts/PosDiscountForm";
import PosTaxesList from "@/pages/pos-taxes/PosTaxesList";
import PosTaxForm from "@/pages/pos-taxes/PosTaxForm";
import InventoryAlerts from "@/pages/alerts/InventoryAlerts";
import Transfer from "./pages/Transfer/Transfer";
import TransferAdd from "./pages/Transfer/TransferAdd";
import TransferDetails from "./pages/Transfer/TransferDetails";
import Waste from "./pages/Waste/Waste";
import WasteAdd from "./pages/Waste/WasteAdd";
import Stocking from "./pages/Stocking/Stocking";
import StockingAdd from "./pages/Stocking/StockingAdd";
import StockingDetails from "./pages/Stocking/StockingDetails";
import ExpenseCategories from "./pages/expenses/ExpenseCategories";
import ExpenseCategoryForm from "./pages/expenses/ExpenseCategoryForm";
import Expenses from "./pages/expenses/Expenses";
import ExpenseForm from "./pages/expenses/ExpenseForm";
import Purchase from "./pages/Purchase/Purchase";
import PurchaseAdd from "./pages/Purchase/PurchaseAdd";
import PurchaseDetails from "./pages/Purchase/PurchaseDetails";
import Ledger from "./pages/Ledger/Ledger";
import ProductMovements from "./pages/ProductMovements/ProductMovements";
import PosOrders from "./pages/orders/PosOrders";
import BarcodeLabels from "./pages/BarcodeLabels/BarcodeLabels";
import FinancialReport from "./pages/reports/FinancialReport";
import ReturnsReport from "./pages/reports/ReturnsReport";
import PosProductReport from "./pages/reports/PosProductReport";


function App() {
  return (
    <I18nProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/upgrade" element={<UpgradePackage />} />

          <Route element={<PermissionRoute />}>
            <Route element={<Layout />}>
              <Route path="/home" element={<ModulesHome />} />
              <Route path="/" element={<Dashboard />} />
              <Route path="/settings" element={<StoreSettings />} />
              <Route path="/oauth-settings" element={<OAuthSettings />} />
              <Route path="/bulk-apply" element={<BulkApply />} />
              <Route path="/bundles" element={<BundlesList />} />
              <Route path="/bundles/add" element={<BundleForm />} />
              <Route path="/bundles/edit/:id" element={<BundleForm />} />
              <Route
                path="/reports"
                element={<Navigate to="/reports/sales" replace />}
              />
              <Route path="/reports/sales" element={<SalesOverviewReport />} />
              <Route
                path="/reports/product-sales"
                element={<ProductSalesReport />}
              />
              <Route
                path="/reports/payment-method-sales"
                element={<PaymentMethodSalesReport />}
              />

              {/* Admins */}
              <Route path="/admins" element={<AdminsList />} />
              <Route path="/admins/add" element={<AdminForm />} />
              <Route path="/admins/edit/:id" element={<AdminForm />} />

              {/* Roles & Permissions */}
              <Route path="/roles" element={<RolesList />} />
              <Route path="/roles/add" element={<RoleForm />} />
              <Route path="/roles/edit/:id" element={<RoleForm />} />

              {/* Staff */}
              <Route path="/staff" element={<StaffList />} />
              <Route path="/staff/add" element={<StaffForm />} />
              <Route path="/staff/edit/:id" element={<StaffForm />} />
              {/* Branches */}
              <Route path="/branch" element={<Branches />} />
              <Route path="/branch/add" element={<BranchesAdd />} />
              <Route path="/branch/edit/:id" element={<BranchesAdd />} />

              {/* Warehouses */}
              <Route path="/warehouses" element={<Warehouse />} />
              <Route path="/warehouses/add" element={<WarehouseAdd />} />
              <Route path="/warehouses/edit/:id" element={<WarehouseAdd />} />
              <Route path="/location-stock" element={<LocationStock />} />
              <Route
                path="/warehouses/:id/stock"
                element={<LocationStock type="warehouses" />}
              />
              <Route
                path="/branch/:id/stock"
                element={<LocationStock type="branches" />}
              />

              {/* POS Discounts & POS Taxes */}
              <Route path="/pos-discounts" element={<PosDiscountsList />} />
              <Route path="/pos-discounts/add" element={<PosDiscountForm />} />
              <Route path="/pos-discounts/edit/:id" element={<PosDiscountForm />} />
              <Route path="/pos-taxes" element={<PosTaxesList />} />
              <Route path="/pos-taxes/add" element={<PosTaxForm />} />
              <Route path="/pos-taxes/edit/:id" element={<PosTaxForm />} />

              {/* Inventory Alerts */}
              <Route path="/inventory-alerts" element={<InventoryAlerts />} />

              {/* Transfers */}
              <Route path="/transfers" element={<Transfer />} />
              <Route path="/transfers/add" element={<TransferAdd />} />
              <Route path="/transfers/:id" element={<TransferDetails />} />
              {/* Wasted Products */}
              <Route path="/wasted-products" element={<Waste />} />
              <Route path="/wasted-products/add" element={<WasteAdd />} />
              <Route path="/wasted-products/edit/:id" element={<WasteAdd />} />

              {/* Stocking */}
              <Route path="/stocking" element={<Stocking />} />
              <Route path="/stocking/add" element={<StockingAdd />} />
              <Route path="/stocking/:id" element={<StockingDetails />} />

              {/* Expense Categories */}
              <Route path="/expense-categories" element={<ExpenseCategories />} />
              <Route path="/expense-categories/add" element={<ExpenseCategoryForm />} />
              <Route path="/expense-categories/edit/:id" element={<ExpenseCategoryForm />} />

              {/* Expenses */}
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/expenses/add" element={<ExpenseForm />} />
              <Route path="/expenses/edit/:id" element={<ExpenseForm />} />

              {/* Purchases */}
              <Route path="/purchases" element={<Purchase />} />
              <Route path="/purchases/add" element={<PurchaseAdd />} />
              <Route path="/purchases/edit/:id" element={<PurchaseAdd />} />
              <Route path="/purchases/:id" element={<PurchaseDetails />} />

              {/* Ledger */}
              <Route path="/ledger" element={<Ledger />} />

              {/* Product Movements */}
              <Route path="/product-movements" element={<ProductMovements />} />
              <Route path="/products/:id/movements" element={<ProductMovements />} />

              {/* Languages */}
              <Route path="/languages" element={<LanguagesList />} />
              <Route path="/languages/add" element={<LanguageForm />} />
              <Route path="/languages/edit/:id" element={<LanguageForm />} />

              {/* Customers */}
              <Route path="/customers" element={<CustomersList />} />
              <Route path="/customers/add" element={<CustomerForm />} />
              <Route path="/customers/edit/:id" element={<CustomerForm />} />
              <Route path="/customer-groups" element={<CustomerGroupsList />} />
              <Route path="/customer-groups/add" element={<CustomerGroupForm />} />
              <Route
                path="/customer-groups/edit/:id"
                element={<CustomerGroupForm />}
              />
              <Route path="/contacts" element={<ContactsList />} />
              <Route path="/custom-domains" element={<CustomDomains />} />

              {/* Addresses */}
              <Route path="/addresses" element={<AddressesList />} />
              <Route path="/addresses/add" element={<AddressForm />} />
              <Route path="/addresses/edit/:id" element={<AddressForm />} />

              {/* Cities */}
              <Route path="/cities" element={<CitiesList />} />
              <Route path="/cities/add" element={<CityForm />} />
              <Route path="/cities/edit/:id" element={<CityForm />} />

              {/* Zones */}
              <Route path="/zones" element={<ZonesList />} />
              <Route path="/zones/add" element={<ZoneForm />} />
              <Route path="/zones/edit/:id" element={<ZoneForm />} />

              {/* Categories */}
              <Route path="/categories" element={<CategoriesList />} />
              <Route path="/categories/add" element={<CategoryForm />} />
              <Route path="/categories/edit/:id" element={<CategoryForm />} />
              <Route path="/sub_categories" element={<SubCategoriesList />} />
              <Route path="/sub_categories/add" element={<SubCategoryForm />} />
              <Route path="/sub_categories/edit/:id" element={<SubCategoryForm />} />

              {/* Brands */}
              <Route path="/brands" element={<BrandsList />} />
              <Route path="/brands/add" element={<BrandForm />} />
              <Route path="/brands/edit/:id" element={<BrandForm />} />

              {/* Attributes */}
              <Route path="/attributes" element={<AttributesList />} />
              <Route path="/attributes/add" element={<AttributeForm />} />
              <Route path="/attributes/edit/:id" element={<AttributeForm />} />
              <Route path="/attributes/color" element={<ColorValues />} />

              {/* Products */}
              <Route path="/products" element={<ProductsList />} />
              <Route path="/products/add" element={<ProductForm />} />
              <Route path="/products/edit/:id" element={<ProductForm />} />

              {/* Taxes */}
              <Route path="/taxes" element={<TaxesList />} />
              <Route path="/taxes/add" element={<TaxForm />} />
              <Route path="/taxes/edit/:id" element={<TaxForm />} />

              {/* Discounts */}
              <Route path="/discounts" element={<DiscountsList />} />
              <Route path="/discounts/add" element={<DiscountForm />} />
              <Route path="/discounts/edit/:id" element={<DiscountForm />} />

              {/* Flash Discounts */}
              <Route path="/flash-discounts" element={<FlashDiscountsList />} />
              <Route path="/flash-discounts/add" element={<FlashDiscountForm />} />
              <Route path="/flash-discounts/edit/:id" element={<FlashDiscountForm />} />

              {/* Warranties */}
              <Route path="/warranties" element={<WarrantiesList />} />
              <Route path="/warranties/add" element={<WarrantyForm />} />
              <Route path="/warranties/edit/:id" element={<WarrantyForm />} />

              {/* Popups */}
              <Route path="/popups" element={<PopupsList />} />
              <Route path="/popups/add" element={<PopupForm />} />
              <Route path="/popups/edit/:id" element={<PopupForm />} />

              {/* Payment Methods */}
              <Route path="/payment-methods" element={<PaymentMethodsList />} />
              <Route path="/payment-methods/add" element={<PaymentMethodForm />} />
              <Route path="/payment-methods/edit/:id" element={<PaymentMethodForm />} />

              {/* Payment Gateways */}
              <Route path="/payment-gateways" element={<PaymentGateways />} />
              <Route path="/cash-settings" element={<CashSettings />} />
              <Route path="/cash-settings/add" element={<CashAdd />} />
              <Route path="/cash-settings/edit/:id" element={<CashAdd />} />
              <Route path="/boosta" element={<BoostaSettings />} />
              <Route path="/themes" element={<ThemesSettings />} />
              <Route path="/sections" element={<Sections />} />
              <Route path="/sections/add" element={<SectionsAdd />} />
              <Route path="/sections/edit/:identifier" element={<SectionsAdd />} />
              {/* Financial Accounts */}
              <Route path="/financial-accounts" element={<Financial />} />
              <Route path="/financial-accounts/add" element={<FinancialAdd />} />
              <Route path="/financial-accounts/edit/:id" element={<FinancialAdd />} />
              {/* Suppliers */}
              <Route path="/suppliers" element={<Supplier />} />
              <Route path="/suppliers/add" element={<SupplierAdd />} />
              <Route path="/suppliers/edit/:id" element={<SupplierAdd />} />

              {/* Points of Sale */}
              <Route path="/pos" element={<POS />} />
              <Route path="/pos/add" element={<POSAdd />} />
              <Route path="/pos/edit/:id" element={<POSAdd />} />
              {/* Shifts */}
              <Route path="/shifts" element={<Shift />} />
              <Route path="/shifts/add" element={<ShiftAdd />} />
              <Route path="/shifts/edit/:id" element={<ShiftAdd />} />
              {/* Cashiers */}
              <Route path="/cashiers" element={<Cashier />} />
              <Route path="/cashiers/add" element={<CashierAdd />} />
              <Route path="/cashiers/edit/:id" element={<CashierAdd />} />
              {/* Cashier Shifts */}
              <Route path="/cashier-shifts" element={<CashierShifts />} />
              {/* Units */}
              <Route path="/units" element={<Unit />} />
              <Route path="/units/add" element={<UnitForm />} />
              <Route path="/units/edit/:id" element={<UnitForm />} />
              {/*LocationStock */}
              <Route path="/warehouses/:id/stock" element={<LocationStock type="warehouses" />} />
              <Route path="/branches/:id/stock" element={<LocationStock type="branches" />} />



              {/* Orders */}
              <Route path="/orders" element={<OrdersList />} />
              <Route path="/orders/pending" element={<OrdersList />} />
              <Route path="/orders/confirmed" element={<OrdersList />} />
              <Route path="/orders/accepted" element={<OrdersList />} />
              <Route path="/orders/rejected" element={<OrdersList />} />
              <Route path="/orders/cancelled" element={<OrdersList />} />
              <Route path="/orders/returned" element={<OrdersList />} />
              <Route path="/orders/out-for-deliver" element={<OrdersList />} />
              <Route path="/orders/delivered" element={<OrdersList />} />
              <Route path="/orders/rated" element={<OrdersList />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/refunds" element={<RefundsList />} />
              <Route path="/refunds/:id" element={<RefundDetail />} />

              {/* POS Orders */}
              <Route path="/pos-orders" element={<PosOrders />} />

            </Route>
          </Route>

          <Route element={<Layout />}>
            <Route path="/tracking-pixels" element={<TrackingPixels />} />
            <Route path="/smtp-settings" element={<SmtpSettings />} />
            <Route path="/meta-ads" element={<MetaAds />} />
            <Route path="/reports/product-stock" element={<ProductStockReport />} />
            <Route path="/reports/financial" element={<FinancialReport />} />
            <Route path="/reports/returns" element={<ReturnsReport />} />
            <Route path="/reports/pos-products" element={<PosProductReport />} />
            <Route path="/barcode-labels" element={<BarcodeLabels />} />
            <Route path="/measurement-points" element={<MeasurementPoints />} />
            <Route path="/measurement-points/add" element={<MeasurementPointForm />} />
            <Route path="/measurement-points/edit/:id" element={<MeasurementPointForm />} />
            <Route path="/size-charts" element={<SizeChartsList />} />
            <Route path="/size-charts/add" element={<SizeChartForm />} />
            <Route path="/size-charts/edit/:id" element={<SizeChartForm />} />
            <Route path="/custom-labels" element={<CustomLabelsList />} />
            <Route path="/custom-labels/add" element={<CustomLabelForm />} />
            <Route path="/custom-labels/edit/:id" element={<CustomLabelForm />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </I18nProvider>
  );
}

export default App;

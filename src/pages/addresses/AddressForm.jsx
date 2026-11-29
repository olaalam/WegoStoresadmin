import { useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function AddressForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["address", id],
    url: `/sub_admin/addresses/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["addresses-lists"],
    url: "/sub_admin/addresses/lists",
  });

  const rawAddress = initialFromState || data?.data?.address;
  const [selectedCityId, setSelectedCityId] = useState(
    rawAddress?.city_id || ""
  );

  const customers = (listsRes?.data?.customers || []).map((c) => ({
    label: c.name,
    value: c.id,
  }));
  const cities = (listsRes?.data?.cities || []).map((c) => ({
    label: c.name,
    value: c.id,
  }));
  const activeCity = selectedCityId || rawAddress?.city_id;
  const zones = (listsRes?.data?.zones || [])
    .filter((z) => !activeCity || z.city_id === activeCity)
    .map((z) => ({
      label: z.name,
      value: z.id,
    }));

  const defaultCustomerId = searchParams.get("customer_id") || "";
  const initialData = rawAddress || (defaultCustomerId ? { customer_id: defaultCustomerId } : undefined);

  const fields = [
    {
      name: "customer_id",
      label: "Customer",
      type: "select",
      required: true,
      options: customers,
    },
    {
      name: "city_id",
      label: "City",
      type: "select",
      required: true,
      options: cities,
      onChange: (val) => setSelectedCityId(val),
    },
    {
      name: "zone_id",
      label: "Zone",
      type: "select",
      required: true,
      options: zones,
    },
    {
      name: "address",
      label: "Address",
      required: true,
      placeholder: "12 El Tahrir St",
    },
    { name: "street", label: "Street", required: false, placeholder: "Tahrir" },
    {
      name: "building_num",
      label: "Building No.",
      required: false,
      placeholder: "12",
    },
    { name: "floor", label: "Floor", required: false, placeholder: "3" },
    {
      name: "additional_data",
      label: "Additional Info",
      required: false,
      placeholder: "Near Metro",
    },
    {
      name: "lat",
      label: "Latitude",
      required: false,
      placeholder: "30.0444",
    },
    {
      name: "lng",
      label: "Longitude",
      required: false,
      placeholder: "31.2357",
    },
  ];

  return (
    <AddPage
      title="Address"
      apiUrl="/sub_admin/addresses"
      queryKey="addresses"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => ({
        customer_id: values.customer_id,
        city_id: values.city_id,
        zone_id: values.zone_id,
        address: values.address,
        street: values.street || null,
        building_num: values.building_num || null,
        floor: values.floor || null,
        additional_data: values.additional_data || null,
        lat: values.lat || null,
        lng: values.lng || null,
      })}
      onSuccessAction={() =>
        navigate(
          initialData?.customer_id
            ? `/addresses?customer_id=${initialData.customer_id}`
            : "/addresses"
        )
      }
    />
  );
}

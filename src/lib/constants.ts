export const STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh",
  "Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha",
  "Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir",
  "Ladakh","Lakshadweep","Puducherry",
] as const;

export const PRODUCT_CATEGORIES = [
  "Handloom & Textiles","Handicrafts","Pickles & Food","Spices","Organic Produce","Jewellery","Home Decor","Beauty & Wellness","Other",
];
export const SERVICE_CATEGORIES = [
  "Tailoring","Beauty & Mehendi","Catering & Cooking","Tuition","Childcare","Embroidery","Agriculture Support","Data Entry & Digital","Other",
];

export const ROLE_LABELS: Record<string, string> = {
  member: "SHG Member", buyer: "Buyer", coordinator: "Coordinator",
  district_admin: "District Admin", state_admin: "State Admin", national_admin: "National Admin",
};

export const inr = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n ?? 0));

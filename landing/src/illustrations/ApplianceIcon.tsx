export type ApplianceName = "Air conditioner" | "Refrigerator" | "Washing machine" | "Television" | "Inverter";

function ApplianceShape({ name }: { name: ApplianceName }) {
  if (name === "Air conditioner") {
    return (
      <>
        <rect x="4" y="12" width="40" height="16" rx="5" />
        <path d="M10 33 V38 M18 33 V40 M26 33 V40 M34 33 V38" />
        <path d="M34 18 H38" />
      </>
    );
  }
  if (name === "Refrigerator") {
    return (
      <>
        <rect x="12" y="4" width="24" height="40" rx="4" />
        <path d="M12 18 H36 M16 10 V14 M16 22 V28" />
      </>
    );
  }
  if (name === "Washing machine") {
    return (
      <>
        <rect x="8" y="4" width="32" height="40" rx="4" />
        <path d="M8 12 H40" />
        <circle cx="24" cy="28" r="9" />
        <path d="M30 8 H34" />
      </>
    );
  }
  if (name === "Television") {
    return (
      <>
        <rect x="4" y="8" width="40" height="26" rx="3" />
        <path d="M18 42 H30 M24 34 V42" />
      </>
    );
  }
  return (
    <>
      <rect x="8" y="10" width="32" height="30" rx="4" />
      <path d="M14 18 H22 M14 24 H18" />
      <circle cx="31" cy="22" r="3" />
      <path d="M16 6 V10 M32 6 V10" />
    </>
  );
}

export function ApplianceIcon({ name }: { name: ApplianceName }) {
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ApplianceShape name={name} />
    </svg>
  );
}

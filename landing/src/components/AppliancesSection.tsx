import { appliances } from "../content";
import { ApplianceIcon } from "../illustrations/ApplianceIcon";

export function AppliancesSection() {
  return (
    <section className="section" id="appliances">
      <h2 className="section-title">
        One assistant for <em>the whole home</em>
      </h2>
      <ul className="appliances">
        {appliances.map((appliance) => (
          <li key={appliance}>
            <ApplianceIcon name={appliance} />
            {appliance}
          </li>
        ))}
      </ul>
    </section>
  );
}

import { database } from "../src/database/database-connection.js";
import { createServiceTicket } from "../src/database/service-tickets-repository.js";
import { createTicketId } from "../src/domain/create-ticket-id.js";
import { createVideoHelpUrl } from "../src/video-help/video-help-url.js";

const demoCustomerPhone = "+910000000010";
const ticketId = createTicketId();

await createServiceTicket({
  ticketId,
  customerPhone: demoCustomerPhone,
  applianceType: "air_conditioner",
  model: "CX-15",
  errorCode: "E4",
  errorCodeMeaning: "Indoor coil temperature sensor fault or blocked airflow",
  problemDescription: "AC cooling aagala, display la E4 nu varudhu, filter clean pannala",
  warrantyStatus: "in_warranty",
  likelyPart: "no_part",
  repairAction: "guided_repair_call",
  ticketStatus: "guided_repair_call",
  repairSteps: [],
});

console.log(`Demo ticket: ${ticketId}`);
console.log(`Video help link (valid for 30 minutes): ${createVideoHelpUrl(ticketId)}`);
await database.end();

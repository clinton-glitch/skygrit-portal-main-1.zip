import type { Passenger } from "../types";

/* From the sheet "Skygrit_Airline_Passenger_Test_Data", which the passenger server also uses, so each of these can sign in to the passenger app.
   The sheet says every name, contact and ticket number in it is fictional. */

/* Disruptions and Flights tabs: flight ID, number, from, to, departure, what happened, flight type. */
const FLIGHTS: Record<string, [string, string, string, string, string, string]> = {
  FLT0006: ["WB554", "NBO", "KGL", "2027-01-26 14:45", "Cancellation", "International"],
  FLT0018: ["WB346", "LOS", "PHC", "2027-01-05 18:15", "Delay", "Domestic"],
  FLT0021: ["WB743", "NBO", "KGL", "2027-01-12 08:30", "Cancellation", "International"],
  FLT0023: ["WB568", "LOS", "ACC", "2027-01-27 06:30", "Cancellation", "International"],
  FLT0028: ["WB942", "LOS", "ACC", "2027-01-18 10:30", "Delay", "International"],
  FLT0030: ["WB461", "KGL", "DAR", "2027-01-06 18:30", "Cancellation", "International"],
};

/* The sheet has a booking channel and no client, so each channel uses the general client that covers it. */
const CLIENTS: Record<string, string> = { "Airline Website": "CL-10012", "Mobile App": "CL-10012", "Corporate Travel Desk": "CL-10011", OTA: "CL-10014", "Travel Agent": "CL-10014" };

/* Bookings and Passengers tabs: flight ID, first name, last name, PNR, ticket number, channel, cabin, fare brand, email, phone. */
const BOOKINGS = [
  ["FLT0006", "Nadia", "Adeyemi", "CM2524", "230-8664105957", "OTA", "Economy", "Business Flex", "nadia.adeyemi12@example.com", "+2348030513739"],
  ["FLT0006", "Amina", "Dlamini", "HN4022", "230-8118083267", "OTA", "Economy", "Business Flex", "amina.dlamini71@example.com", "+2348079583757"],
  ["FLT0006", "Amina", "Sule", "RK3298", "230-6098549568", "OTA", "Economy", "Saver", "amina.sule55@example.com", "+2348038470244"],
  ["FLT0006", "Esther", "Ibrahim", "NR1483", "230-2832508021", "Travel Agent", "Business", "Business Flex", "esther.ibrahim7@example.com", "+2348017507864"],
  ["FLT0006", "Chiamaka", "Osei", "PJ5329", "230-1558631501", "Corporate Travel Desk", "Economy", "Basic", "chiamaka.osei24@example.com", "+2348037415205"],
  ["FLT0018", "Amara", "Boateng", "TJ2946", "230-5710211115", "Travel Agent", "Economy", "Business Flex", "amara.boateng47@example.com", "+2348028213276"],
  ["FLT0018", "Michael", "Musa", "HQ6671", "230-5961208540", "Mobile App", "Economy", "Business Flex", "michael.musa93@example.com", "+2348018126895"],
  ["FLT0018", "David", "Abdullahi", "YE8586", "230-4928783441", "Corporate Travel Desk", "Economy", "Saver", "david.abdullahi97@example.com", "+2348070667140"],
  ["FLT0018", "Michael", "Diallo", "UX7227", "230-7951902330", "Mobile App", "Business", "Business Flex", "michael.diallo46@example.com", "+2348055114543"],
  ["FLT0018", "Victor", "Musa", "RJ6289", "230-8852676046", "Travel Agent", "Economy", "Business Flex", "victor.musa102@example.com", "+2348099927658"],
  ["FLT0018", "Fatima", "Mensah", "PT8779", "230-6307042062", "Travel Agent", "Economy", "Business Flex", "fatima.mensah30@example.com", "+2348038195995"],
  ["FLT0018", "Esther", "Dlamini", "JZ2480", "230-2224363672", "OTA", "Economy", "Saver", "esther.dlamini76@example.com", "+2348071115319"],
  ["FLT0018", "Ruth", "Osei", "QH7025", "230-3591527330", "Mobile App", "Economy", "Flex", "ruth.osei41@example.com", "+2348084813739"],
  ["FLT0021", "Ada", "Kamau", "ZL5444", "230-4547630097", "Corporate Travel Desk", "Economy", "Flex", "ada.kamau95@example.com", "+2348047215199"],
  ["FLT0021", "Ruth", "Boateng", "AX7164", "230-8418332121", "Airline Website", "Premium Economy", "Basic", "ruth.boateng45@example.com", "+2348074019136"],
  ["FLT0021", "Samuel", "Boateng", "SH1930", "230-7872090713", "Travel Agent", "Economy", "Flex", "samuel.boateng34@example.com", "+2348024549543"],
  ["FLT0021", "Amina", "Dlamini", "QU8341", "230-7435820151", "Travel Agent", "Economy", "Saver", "amina.dlamini71@example.com", "+2348079583757"],
  ["FLT0021", "Chiamaka", "Ibrahim", "TR7839", "230-7588062385", "OTA", "Economy", "Basic", "chiamaka.ibrahim89@example.com", "+2348059470729"],
  ["FLT0023", "Victor", "Nwosu", "SH2988", "230-5231112087", "Mobile App", "Business", "Saver", "victor.nwosu92@example.com", "+2348092631441"],
  ["FLT0023", "Chiamaka", "Kamau", "TS4312", "230-1643611097", "Travel Agent", "Economy", "Basic", "chiamaka.kamau68@example.com", "+2348087342561"],
  ["FLT0023", "David", "Dlamini", "QB8429", "230-7079202254", "Corporate Travel Desk", "Economy", "Basic", "david.dlamini27@example.com", "+2348056020613"],
  ["FLT0023", "Amina", "Abdullahi", "WL2562", "230-4947728706", "Mobile App", "Economy", "Business Flex", "amina.abdullahi2@example.com", "+2348097226012"],
  ["FLT0023", "Michael", "Abdullahi", "LM2745", "230-1393077279", "Travel Agent", "Premium Economy", "Saver", "michael.abdullahi49@example.com", "+2348043189803"],
  ["FLT0023", "David", "Akinyemi", "NL5775", "230-8013262671", "Corporate Travel Desk", "Economy", "Flex", "david.akinyemi78@example.com", "+2348065026398"],
  ["FLT0028", "Ada", "Adeyemi", "QC6236", "230-8163317351", "Airline Website", "Economy", "Saver", "ada.adeyemi18@example.com", "+2348066851760"],
  ["FLT0028", "Joseph", "Okafor", "TN9664", "230-5203589186", "Airline Website", "Economy", "Flex", "joseph.okafor85@example.com", "+2348011086890"],
  ["FLT0028", "Emeka", "Kamau", "VN2871", "230-6789292252", "OTA", "Economy", "Flex", "emeka.kamau86@example.com", "+2348094322033"],
  ["FLT0028", "John", "Diallo", "VS4090", "230-8506931282", "Travel Agent", "Premium Economy", "Flex", "john.diallo4@example.com", "+2348060806024"],
  ["FLT0028", "Oluwaseun", "Okafor", "UK8598", "230-4655935832", "OTA", "Economy", "Flex", "oluwaseun.okafor96@example.com", "+2348089034501"],
  ["FLT0028", "Chiamaka", "Ibrahim", "FD3171", "230-1684598046", "OTA", "Economy", "Business Flex", "chiamaka.ibrahim89@example.com", "+2348059470729"],
  ["FLT0028", "Zainab", "Yusuf", "GY6536", "230-2780136605", "Corporate Travel Desk", "Economy", "Business Flex", "zainab.yusuf120@example.com", "+2348088213973"],
  ["FLT0028", "Amina", "Dlamini", "VY5760", "230-8243940366", "Mobile App", "Economy", "Saver", "amina.dlamini71@example.com", "+2348079583757"],
  ["FLT0030", "Chiamaka", "Osei", "AK2758", "230-6733962236", "OTA", "Economy", "Flex", "chiamaka.osei24@example.com", "+2348037415205"],
  ["FLT0030", "Ruth", "Nwosu", "VS5135", "230-8796286443", "Travel Agent", "Economy", "Saver", "ruth.nwosu14@example.com", "+2348045575298"],
  ["FLT0030", "Emeka", "Bello", "UX1539", "230-8947526020", "Airline Website", "Economy", "Flex", "emeka.bello6@example.com", "+2348096977837"],
  ["FLT0030", "Samuel", "Boateng", "GW8265", "230-4475911318", "Airline Website", "Premium Economy", "Basic", "samuel.boateng34@example.com", "+2348024549543"],
  ["FLT0030", "Grace", "Nwosu", "YF2324", "230-7389111087", "Mobile App", "Business", "Saver", "grace.nwosu115@example.com", "+2348094743076"],
  ["FLT0030", "Daniel", "Mensah", "VB5934", "230-2537965898", "Travel Agent", "Economy", "Saver", "daniel.mensah91@example.com", "+2348023044889"],
];

export const passengers: Passenger[] = BOOKINGS.map(([id, first, last, pnr, ticket, channel, cabin, ticketClass, email, phone], i) => {
  const [flight, from, to, departs, disruption, flightType] = FLIGHTS[id];
  return { id: `PAX-${i + 1}`, pnr, ticket, first, last, email, phone, flight, from, to, departs, disruption, cabin, ticketClass, status: "Active", updated: "2026-12-28", flightType, clientId: CLIENTS[channel] };
});

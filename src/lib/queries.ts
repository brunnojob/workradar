import { queryOptions } from "@tanstack/react-query";
import { listLeads } from "./radar.functions";
export const leadsQuery = queryOptions({ queryKey: ["leads"], queryFn: () => listLeads() });
export type LeadRow = Awaited<ReturnType<typeof listLeads>>["leads"][number];

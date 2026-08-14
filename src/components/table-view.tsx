import { Fragment, useState } from "react";
import { usePaginatedQuery } from "convex/react";
import { ChevronDown, ChevronRight, Database, Rows3 } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

const tables = [
  {
    name: "monthlyMetrics",
    label: "Monthly metrics",
    description: "Monthly funnel counts, recurring revenue, and churn.",
    columns: ["_id", "_creationTime", "key", "label", "leads", "trials", "activated", "paid", "mrr", "churned"],
  },
  {
    name: "channelMetrics",
    label: "Channel metrics",
    description: "Acquisition-channel funnel and revenue aggregates.",
    columns: ["_id", "_creationTime", "key", "name", "leads", "trials", "paid", "mrr", "priorMrr", "color"],
  },
  {
    name: "customers",
    label: "Customers",
    description: "Unified customer identities and lifecycle state.",
    columns: ["_id", "_creationTime", "externalId", "unifiedId", "stripeId", "ghlId", "adminId", "name", "company", "plan", "email", "channelKey", "state", "mrr", "updatedAt"],
  },
  {
    name: "webhookEvents",
    label: "Webhook events",
    description: "Webhook ledger metadata and processing outcomes.",
    columns: ["_id", "_creationTime", "providerEventId", "customerId", "source", "type", "payload", "status", "receivedAt", "processedAt", "error"],
  },
  {
    name: "webhookEventPayloads",
    label: "Webhook payloads",
    description: "Raw provider payloads linked to webhook events.",
    columns: ["_id", "_creationTime", "eventId", "payload"],
  },
  {
    name: "mockDeliveries",
    label: "Mock deliveries",
    description: "Simulator delivery attempts, responses, and errors.",
    columns: ["_id", "_creationTime", "providerEventId", "source", "type", "customerId", "status", "attempts", "statusCode", "error", "createdAt"],
  },
  {
    name: "mockStream",
    label: "Mock stream",
    description: "Durable webhook simulator scheduling state.",
    columns: ["_id", "_creationTime", "key", "running", "scenario", "intervalMs", "generation", "expiresAt", "lastRunAt"],
  },
] as const;

type TableName = (typeof tables)[number]["name"];
type TableRow = Record<string, unknown> & { _id: string };

const dateColumns = new Set(["_creationTime", "updatedAt", "receivedAt", "processedAt", "lastEventAt", "createdAt", "expiresAt", "lastRunAt"]);
const card = "rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]";

function json(value: unknown, spaces?: number) {
  try {
    return JSON.stringify(value, (_, nested) => typeof nested === "bigint" ? `${nested}n` : nested, spaces) ?? String(value);
  } catch {
    return String(value);
  }
}

function CellValue({ column, value }: { column: string; value: unknown }) {
  if (value === undefined) return <span className="text-[#b0b4b5]">—</span>;
  if (value === null) return <span className="font-mono text-[#969da1]">null</span>;

  if (dateColumns.has(column) && typeof value === "number") {
    return <span title={String(value)}>{new Date(value).toLocaleString()}</span>;
  }

  if (typeof value === "boolean") {
    return (
      <Badge className={value ? "border-[#cde6d8] bg-[#eaf6ef] text-[#287b53]" : "border-[#e1e2de] bg-[#f4f4f1] text-[#747c80]"}>
        {String(value)}
      </Badge>
    );
  }

  if (typeof value === "object") {
    const serialized = json(value);
    return <code className="block max-w-[260px] truncate text-[10px] text-[#4f626d]" title={serialized}>{serialized}</code>;
  }

  const text = String(value);
  return (
    <span className={cn("block max-w-[260px] truncate", (column === "_id" || column.endsWith("Id")) && "font-mono text-[10px]")} title={text}>
      {text}
    </span>
  );
}

export function TableView() {
  const [tableName, setTableName] = useState<TableName>("monthlyMetrics");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const table = tables.find((item) => item.name === tableName)!;
  const { results, status, loadMore } = usePaginatedQuery(
    api.tableView.rows,
    { table: tableName },
    { initialNumItems: 25 },
  );
  const rows = results as TableRow[];

  const selectTable = (name: TableName) => {
    setTableName(name);
    setExpandedRow(null);
  };

  return (
    <>
      <div className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[32px]">Table view</h1>
            <p className="mt-1 max-w-2xl text-[13px] text-[#737d84]">Browse every Convex table and inspect its raw documents in real time.</p>
          </div>
          <Badge className="border-[#d9ddd9] bg-white text-[#667279]">Read only</Badge>
        </div>
      </div>

      <label className="mb-3 block lg:hidden">
        <span className="mb-1.5 block text-[9px] font-bold uppercase tracking-[.12em] text-[#858d91]">Database table</span>
        <select
          value={tableName}
          onChange={(event) => selectTable(event.target.value as TableName)}
          className="h-10 w-full rounded-lg border border-[#d8dad5] bg-white px-3 text-xs font-semibold outline-none focus:border-[#008088]"
        >
          {tables.map((item) => <option key={item.name} value={item.name}>{item.label}</option>)}
        </select>
      </label>

      <div className="grid items-start gap-3 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className={cn(card, "hidden overflow-hidden p-2 lg:block")}>
          <div className="px-3 pb-2 pt-2 text-[9px] font-bold uppercase tracking-[.12em] text-[#8a9195]">Convex tables</div>
          {tables.map((item) => (
            <button
              key={item.name}
              onClick={() => selectTable(item.name)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors",
                tableName === item.name ? "bg-[#eaf5f3] text-[#006f76]" : "text-[#5d6971] hover:bg-[#f5f5f1]",
              )}
            >
              <Database className={cn("size-3.5 shrink-0", tableName === item.name ? "text-[#008088]" : "text-[#9aa1a4]")} />
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold">{item.label}</span>
                <code className="block truncate text-[8px] text-current opacity-55">{item.name}</code>
              </span>
            </button>
          ))}
        </aside>

        <section className={cn(card, "min-w-0 overflow-hidden")}>
          <div className="flex flex-col justify-between gap-3 border-b border-[#e9e9e5] p-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <div className="flex items-center gap-2">
                <Rows3 className="size-4 text-[#008088]" />
                <h2 className="text-sm font-bold">{table.label}</h2>
                <code className="hidden rounded bg-[#f0f2ef] px-1.5 py-0.5 text-[9px] text-[#67747b] sm:inline">{table.name}</code>
              </div>
              <p className="mt-1 text-[10px] text-[#858c91]">{table.description}</p>
            </div>
            <span className="text-[10px] font-semibold text-[#7b8489]">{rows.length} {rows.length === 1 ? "row" : "rows"} loaded</span>
          </div>

          {status === "LoadingFirstPage" ? (
            <div className="grid min-h-[260px] place-items-center">
              <div className="text-center">
                <div className="mx-auto size-7 animate-spin rounded-full border-2 border-[#d7d7d1] border-t-[#008088]" />
                <p className="mt-2 text-[10px] font-semibold text-[#7c858a]">Loading rows...</p>
              </div>
            </div>
          ) : rows.length === 0 ? (
            <div className="grid min-h-[240px] place-items-center p-8 text-center">
              <div>
                <Database className="mx-auto size-5 text-[#8c969b]" />
                <p className="mt-2 text-xs font-semibold">This table is empty.</p>
                <p className="mt-1 text-[10px] text-[#8a9296]">New documents will appear here automatically.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="fine-scrollbar overflow-x-auto">
                <table className="w-full text-left" style={{ minWidth: Math.max(780, table.columns.length * 145) }}>
                  <thead>
                    <tr className="border-b border-[#eeeeea] bg-[#fafaf7] text-[9px] font-bold text-[#7f888d]">
                      <th className="sticky left-0 z-10 w-10 bg-[#fafaf7] px-3 py-3" aria-label="Expand row" />
                      {table.columns.map((column) => <th key={column} className="whitespace-nowrap px-3 py-3 font-mono">{column}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const expanded = expandedRow === row._id;
                      return (
                        <Fragment key={row._id}>
                          <tr className={cn("border-b border-[#f0f0ec]", expanded && "bg-[#fbfcfa]")}>
                            <td className={cn("sticky left-0 z-[5] px-3 py-3 align-top", expanded ? "bg-[#fbfcfa]" : "bg-white")}>
                              <button
                                aria-label={expanded ? "Collapse row" : "Expand row"}
                                aria-expanded={expanded}
                                onClick={() => setExpandedRow(expanded ? null : row._id)}
                                className="grid size-6 place-items-center rounded-md text-[#768187] hover:bg-[#edf4f2] hover:text-[#00777e]"
                              >
                                {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                              </button>
                            </td>
                            {table.columns.map((column) => (
                              <td key={column} className="max-w-[280px] px-3 py-3 align-top text-[10px] text-[#53636c]">
                                <CellValue column={column} value={row[column]} />
                              </td>
                            ))}
                          </tr>
                          {expanded && (
                            <tr className="border-b border-[#e6e8e3] bg-[#fbfcfa]">
                              <td colSpan={table.columns.length + 1} className="px-3 pb-3 sm:px-5">
                                <div className="rounded-lg border border-[#314552] bg-[#142737] p-3 shadow-sm">
                                  <div className="mb-2 text-[9px] font-bold uppercase tracking-[.1em] text-[#72c7c6]">Complete document</div>
                                  <pre className="fine-scrollbar max-h-[360px] overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-[#d5e0e5]">{json(row, 2)}</pre>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#e9e9e5] px-4 py-3 sm:px-5">
                <span className="text-[9px] text-[#92989c]">Newest or highest-priority indexed rows first</span>
                {status !== "Exhausted" && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={status === "LoadingMore"}
                    onClick={() => loadMore(25)}
                    className="h-8 text-[10px]"
                  >
                    {status === "LoadingMore" ? "Loading..." : "Load more"}
                  </Button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

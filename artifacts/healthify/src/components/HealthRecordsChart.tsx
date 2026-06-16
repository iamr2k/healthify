import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { HealthRecord } from "@/lib/types";
import { format } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Download, TableIcon } from "lucide-react";

interface Props {
  records: HealthRecord[];
}

type ChartType = "BP" | "SUGAR" | "WEIGHT" | "HEIGHT";

const TYPE_LABELS: Record<ChartType, string> = {
  BP: "Blood Pressure",
  SUGAR: "Blood Sugar",
  WEIGHT: "Weight",
  HEIGHT: "Height",
};

const TYPE_COLORS: Record<ChartType, string> = {
  BP: "#ef4444",
  SUGAR: "#f59e0b",
  WEIGHT: "#10b981",
  HEIGHT: "#06b6d4",
};

const CHIP_COLORS: Record<ChartType, string> = {
  BP: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  SUGAR: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  WEIGHT: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  HEIGHT: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
};

function buildChartData(records: HealthRecord[], type: ChartType) {
  const filtered = records
    .filter((r) => r.type === type)
    .sort((a, b) => new Date(a.measuredAt || a.createdAt).getTime() - new Date(b.measuredAt || b.createdAt).getTime());

  return filtered.map((r) => ({
    date: format(new Date(r.measuredAt || r.createdAt), "MMM d"),
    fullDate: format(new Date(r.measuredAt || r.createdAt), "yyyy-MM-dd"),
    systolic: r.systolic,
    diastolic: r.diastolic,
    sugar: r.sugarLevel,
    weight: r.weight,
    height: r.height,
    unit: type === "SUGAR" ? r.sugarUnit : type === "WEIGHT" ? r.weightUnit : type === "HEIGHT" ? r.heightUnit : undefined,
  }));
}

function buildCsv(records: HealthRecord[], type: ChartType) {
  const filtered = records.filter((r) => r.type === type).sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime());
  const headers = ["Date"];
  if (type === "BP") headers.push("Systolic", "Diastolic");
  if (type === "SUGAR") headers.push("Sugar Level", "Unit");
  if (type === "WEIGHT") headers.push("Weight", "Unit");
  if (type === "HEIGHT") headers.push("Height", "Unit");
  headers.push("Notes");

  const rows = filtered.map((r) => {
    const date = format(new Date(r.measuredAt || r.createdAt), "yyyy-MM-dd");
    const row: string[] = [date];
    if (type === "BP") { row.push(String(r.systolic ?? ""), String(r.diastolic ?? "")); }
    if (type === "SUGAR") { row.push(String(r.sugarLevel ?? ""), r.sugarUnit ?? ""); }
    if (type === "WEIGHT") { row.push(String(r.weight ?? ""), r.weightUnit ?? ""); }
    if (type === "HEIGHT") { row.push(String(r.height ?? ""), r.heightUnit ?? ""); }
    row.push(r.notes ?? "");
    return row;
  });

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function HealthRecordsChart({ records }: Props) {
  const [activeType, setActiveType] = useState<ChartType>("BP");
  const [showTable, setShowTable] = useState(false);

  const data = useMemo(() => buildChartData(records, activeType), [records, activeType]);
  const hasData = data.length > 0;

  const availableTypes = useMemo(() => {
    const types = new Set<ChartType>();
    records.forEach((r) => {
      if (r.type === "BP" || r.type === "SUGAR" || r.type === "WEIGHT" || r.type === "HEIGHT") {
        types.add(r.type);
      }
    });
    return Array.from(types);
  }, [records]);

  const tableRecords = useMemo(() => {
    return records
      .filter((r) => r.type === activeType)
      .sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime());
  }, [records, activeType]);

  const handleDownload = () => {
    const csv = buildCsv(records, activeType);
    const filename = `${activeType.toLowerCase()}_records_${format(new Date(), "yyyy-MM-dd")}.csv`;
    downloadCsv(csv, filename);
  };

  return (
    <div className="space-y-4">
      {/* Chips */}
      <div className="flex flex-wrap gap-2">
        {availableTypes.map((type) => (
          <button
            key={type}
            onClick={() => { setActiveType(type); setShowTable(false); }}
            className={`rounded-xl border px-3 py-1.5 text-sm font-semibold transition-all ${
              activeType === type
                ? "bg-primary/10 text-primary border-primary/30 ring-1 ring-primary/30"
                : CHIP_COLORS[type] + " hover:opacity-80"
            }`}
          >
            {TYPE_LABELS[type]}
          </button>
        ))}
        {availableTypes.length === 0 && (
          <span className="text-sm text-muted-foreground">No chartable records yet.</span>
        )}
      </div>

      {hasData && (
        <>
          <Card className="glass rounded-3xl">
            <CardContent className="p-4 md:p-6">
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                    <YAxis tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "13px",
                        color: "var(--foreground)",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />

                    {activeType === "BP" && (
                      <>
                        <Line type="monotone" dataKey="systolic" name="Systolic" stroke={TYPE_COLORS.BP} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                        <Line type="monotone" dataKey="diastolic" name="Diastolic" stroke="#f87171" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="6 3" />
                      </>
                    )}
                    {activeType === "SUGAR" && (
                      <Line type="monotone" dataKey="sugar" name="Sugar" stroke={TYPE_COLORS.SUGAR} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    )}
                    {activeType === "WEIGHT" && (
                      <Line type="monotone" dataKey="weight" name="Weight" stroke={TYPE_COLORS.WEIGHT} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    )}
                    {activeType === "HEIGHT" && (
                      <Line type="monotone" dataKey="height" name="Height" stroke={TYPE_COLORS.HEIGHT} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="gap-2 rounded-xl" onClick={() => setShowTable((s) => !s)}>
              <TableIcon className="w-4 h-4" />
              {showTable ? "Hide Table" : "View Table"}
            </Button>
            <Button variant="outline" className="gap-2 rounded-xl" onClick={handleDownload}>
              <Download className="w-4 h-4" />
              Download CSV
            </Button>
          </div>

          {showTable && (
            <Card className="glass rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Date</TableHead>
                      {activeType === "BP" && <><TableHead className="text-xs">Systolic</TableHead><TableHead className="text-xs">Diastolic</TableHead></>}
                      {activeType === "SUGAR" && <><TableHead className="text-xs">Sugar</TableHead><TableHead className="text-xs">Unit</TableHead></>}
                      {activeType === "WEIGHT" && <><TableHead className="text-xs">Weight</TableHead><TableHead className="text-xs">Unit</TableHead></>}
                      {activeType === "HEIGHT" && <><TableHead className="text-xs">Height</TableHead><TableHead className="text-xs">Unit</TableHead></>}
                      <TableHead className="text-xs">Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableRecords.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs">{format(new Date(r.measuredAt || r.createdAt), "MMM d, yyyy")}</TableCell>
                        {activeType === "BP" && <><TableCell className="text-xs">{r.systolic}</TableCell><TableCell className="text-xs">{r.diastolic}</TableCell></>}
                        {activeType === "SUGAR" && <><TableCell className="text-xs">{r.sugarLevel}</TableCell><TableCell className="text-xs">{r.sugarUnit}</TableCell></>}
                        {activeType === "WEIGHT" && <><TableCell className="text-xs">{r.weight}</TableCell><TableCell className="text-xs">{r.weightUnit}</TableCell></>}
                        {activeType === "HEIGHT" && <><TableCell className="text-xs">{r.height}</TableCell><TableCell className="text-xs">{r.heightUnit}</TableCell></>}
                        <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{r.notes || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

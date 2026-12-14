import {
  Activity,
  BarChart3,
  BrainCircuit,
  Check,
  CircleDollarSign,
  Clock3,
  Megaphone,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type AdminPreviewSection =
  | "Sales"
  | "Analytics"
  | "Marketing"
  | "CRM"
  | "SaaS plans"
  | "AI usage"
  | "Logistics";
export type AdminPreview = {
  notice: string;
  metrics: {
    label: string;
    value: string;
    note: string;
    icon: LucideIcon;
    tone: string;
  }[];
  chartTitle: string;
  chartSubtitle: string;
  chartValues: number[];
  chartLabels: string[];
  sideTitle: string;
  sideRows: {
    label: string;
    detail: string;
    value: string;
    percent?: number;
  }[];
  tableTitle: string;
  columns: string[];
  rows: string[][];
};

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const sharedSeries = [38, 52, 45, 70, 57, 66, 49, 78, 63, 83, 72, 92];

export const adminPreviews: Record<AdminPreviewSection, AdminPreview> = {
  Sales: {
    notice:
      "Illustrative preview only · order values and payment settlement are not live GoShop data.",
    metrics: [
      {
        label: "Sample order value",
        value: "₦18.4m",
        note: "Illustrative",
        icon: CircleDollarSign,
        tone: "blue",
      },
      {
        label: "Sample completed orders",
        value: "428",
        note: "Illustrative",
        icon: PackageCheck,
        tone: "green",
      },
      {
        label: "Sample average basket",
        value: "₦43k",
        note: "Illustrative",
        icon: Wallet,
        tone: "peach",
      },
      {
        label: "Collections",
        value: "Not connected",
        note: "Provider needed",
        icon: ShieldCheck,
        tone: "lavender",
      },
    ],
    chartTitle: "Example order value",
    chartSubtitle: "Monthly illustrative activity",
    chartValues: sharedSeries,
    chartLabels: months,
    sideTitle: "Revenue forecast",
    sideRows: [
      {
        label: "Sample forecast",
        detail: "Illustrative goal",
        value: "63%",
        percent: 63,
      },
      {
        label: "Sample current",
        detail: "Order value",
        value: "₦65.6k",
        percent: 68,
      },
      {
        label: "Sample overdue",
        detail: "Awaiting confirmation",
        value: "₦34.5k",
        percent: 38,
      },
    ],
    tableTitle: "Example sales activity",
    columns: ["Reference", "Household", "Order total", "Status"],
    rows: [
      ["PREVIEW-1042", "Sample household 01", "₦42,500", "Completed"],
      ["PREVIEW-1038", "Sample household 02", "₦18,200", "Delivered"],
      ["PREVIEW-1031", "Sample household 03", "₦67,900", "In progress"],
    ],
  },
  Analytics: {
    notice:
      "Illustrative preview only · these visitor and conversion values are not live GoShop analytics.",
    metrics: [
      {
        label: "Sample requests",
        value: "1,284",
        note: "Illustrative",
        icon: Activity,
        tone: "blue",
      },
      {
        label: "Sample quote rate",
        value: "72%",
        note: "Illustrative",
        icon: BarChart3,
        tone: "green",
      },
      {
        label: "Sample order completion",
        value: "64%",
        note: "Illustrative",
        icon: Check,
        tone: "peach",
      },
      {
        label: "Sample repeat households",
        value: "38%",
        note: "Illustrative",
        icon: Users,
        tone: "lavender",
      },
    ],
    chartTitle: "Example marketplace activity",
    chartSubtitle: "Sample requests and completed orders",
    chartValues: [28, 43, 34, 66, 50, 75, 61, 83, 70, 94, 77, 100],
    chartLabels: months,
    sideTitle: "Example conversion funnel",
    sideRows: [
      {
        label: "Requests published",
        detail: "Sample volume",
        value: "1,284",
        percent: 100,
      },
      {
        label: "At least one quote",
        detail: "Sample volume",
        value: "925",
        percent: 72,
      },
      {
        label: "Quote accepted",
        detail: "Sample volume",
        value: "593",
        percent: 46,
      },
    ],
    tableTitle: "Example channel overview",
    columns: ["Channel", "Sample activity", "Conversion", "Status"],
    rows: [
      ["Household requests", "1,284", "100%", "Sample only"],
      ["Vendor quotes", "925", "72%", "Sample only"],
      ["Orders created", "593", "46%", "Sample only"],
    ],
  },
  Marketing: {
    notice:
      "Illustrative preview only · campaign records and delivery are not connected to GoShop.",
    metrics: [
      {
        label: "Sample campaigns",
        value: "6",
        note: "Illustrative",
        icon: Megaphone,
        tone: "blue",
      },
      {
        label: "Sample households reached",
        value: "4,820",
        note: "Illustrative",
        icon: Users,
        tone: "green",
      },
      {
        label: "Sample return rate",
        value: "18.6%",
        note: "Illustrative",
        icon: Activity,
        tone: "peach",
      },
      {
        label: "Campaign delivery",
        value: "Not connected",
        note: "Future module",
        icon: ShieldCheck,
        tone: "lavender",
      },
    ],
    chartTitle: "Example campaign engagement",
    chartSubtitle: "Illustrative monthly reach",
    chartValues: [25, 37, 33, 52, 44, 61, 55, 69, 62, 79, 70, 88],
    chartLabels: months,
    sideTitle: "Sample audience",
    sideRows: [
      {
        label: "Returning households",
        detail: "Sample segment",
        value: "2,140",
        percent: 78,
      },
      {
        label: "Abuja households",
        detail: "Sample segment",
        value: "1,680",
        percent: 62,
      },
      {
        label: "Verified vendors",
        detail: "Sample segment",
        value: "186",
        percent: 34,
      },
    ],
    tableTitle: "Example campaign list",
    columns: ["Campaign", "Audience", "Channel", "Status"],
    rows: [
      ["Repeat basket reminder", "Returning households", "Email", "Draft"],
      ["Vendor activation", "Verified vendors", "In-app", "Sample"],
      ["Market day guide", "Abuja households", "Email", "Draft"],
    ],
  },
  CRM: {
    notice:
      "Illustrative preview only · no customer profiles or follow-up activity are shown here.",
    metrics: [
      {
        label: "Sample households",
        value: "2,430",
        note: "Illustrative",
        icon: Users,
        tone: "blue",
      },
      {
        label: "Sample active vendors",
        value: "186",
        note: "Illustrative",
        icon: Store,
        tone: "green",
      },
      {
        label: "Sample repeat shoppers",
        value: "38%",
        note: "Illustrative",
        icon: Activity,
        tone: "peach",
      },
      {
        label: "Follow-ups due",
        value: "24",
        note: "Illustrative",
        icon: Clock3,
        tone: "lavender",
      },
    ],
    chartTitle: "Example household activity",
    chartSubtitle: "Illustrative relationship activity",
    chartValues: [30, 43, 41, 63, 51, 72, 60, 82, 71, 94, 85, 100],
    chartLabels: months,
    sideTitle: "Example relationship queue",
    sideRows: [
      {
        label: "Sample household 01",
        detail: "Household · check-in",
        value: "Today",
      },
      {
        label: "Sample vendor 04",
        detail: "Vendor · profile review",
        value: "Yesterday",
      },
      {
        label: "Sample household 09",
        detail: "Household · support",
        value: "3 days ago",
      },
    ],
    tableTitle: "Example relationship activity",
    columns: ["Record", "Relationship", "Last activity", "Next step"],
    rows: [
      ["Sample household 01", "Household", "Today", "Check-in"],
      ["Sample vendor 04", "Vendor", "Yesterday", "Profile review"],
      ["Sample household 09", "Household", "3 days ago", "Support follow-up"],
    ],
  },
  "SaaS plans": {
    notice:
      "Illustrative preview only · GoShop does not currently manage subscriptions or recurring billing.",
    metrics: [
      {
        label: "Sample plans",
        value: "3",
        note: "Illustrative",
        icon: Wallet,
        tone: "blue",
      },
      {
        label: "Sample subscribers",
        value: "1,920",
        note: "Illustrative",
        icon: Users,
        tone: "green",
      },
      {
        label: "Sample monthly revenue",
        value: "₦2.8m",
        note: "Illustrative",
        icon: CircleDollarSign,
        tone: "peach",
      },
      {
        label: "Recurring billing",
        value: "Not connected",
        note: "Future module",
        icon: ShieldCheck,
        tone: "lavender",
      },
    ],
    chartTitle: "Example subscription trend",
    chartSubtitle: "Illustrative subscriber growth",
    chartValues: [22, 30, 37, 46, 43, 58, 66, 71, 81, 84, 96, 100],
    chartLabels: months,
    sideTitle: "Example plan mix",
    sideRows: [
      {
        label: "Home Essentials",
        detail: "Sample subscribers",
        value: "1,204",
        percent: 63,
      },
      {
        label: "Family Plus",
        detail: "Sample subscribers",
        value: "592",
        percent: 31,
      },
      {
        label: "Concierge",
        detail: "Sample subscribers",
        value: "124",
        percent: 16,
      },
    ],
    tableTitle: "Example plan mix",
    columns: ["Plan", "Sample subscribers", "Sample monthly price", "Billing"],
    rows: [
      ["Home Essentials", "1,204", "₦1,500", "Not connected"],
      ["Family Plus", "592", "₦3,500", "Not connected"],
      ["Concierge", "124", "₦8,000", "Not connected"],
    ],
  },
  "AI usage": {
    notice:
      "Illustrative preview only · request totals, provider tokens, and costs are not live telemetry.",
    metrics: [
      {
        label: "Sample list parses",
        value: "8,420",
        note: "Illustrative",
        icon: BrainCircuit,
        tone: "blue",
      },
      {
        label: "Sample active users",
        value: "2,180",
        note: "Illustrative",
        icon: Users,
        tone: "green",
      },
      {
        label: "Provider costs",
        value: "Not connected",
        note: "Telemetry needed",
        icon: CircleDollarSign,
        tone: "peach",
      },
      {
        label: "Service status",
        value: "Preview",
        note: "Illustrative",
        icon: Activity,
        tone: "lavender",
      },
    ],
    chartTitle: "Example AI request volume",
    chartSubtitle: "Illustrative monthly requests",
    chartValues: [28, 39, 34, 52, 65, 59, 74, 82, 69, 91, 98, 100],
    chartLabels: months,
    sideTitle: "Example usage by capability",
    sideRows: [
      {
        label: "Shopping list parsing",
        detail: "Sample requests",
        value: "5,420",
        percent: 72,
      },
      {
        label: "Request suggestions",
        detail: "Sample requests",
        value: "2,180",
        percent: 46,
      },
      {
        label: "Voice transcription",
        detail: "Sample requests",
        value: "820",
        percent: 24,
      },
    ],
    tableTitle: "Example usage by capability",
    columns: ["Capability", "Sample requests", "Telemetry", "Provider"],
    rows: [
      ["Shopping list parsing", "5,420", "Sample only", "Not connected"],
      ["Request suggestions", "2,180", "Sample only", "Not connected"],
      ["Voice transcription", "820", "Sample only", "Not connected"],
    ],
  },
  Logistics: {
    notice:
      "Illustrative preview only · delivery records are synthetic; courier tracking is not connected.",
    metrics: [
      {
        label: "Sample active deliveries",
        value: "128",
        note: "Illustrative",
        icon: Truck,
        tone: "blue",
      },
      {
        label: "Sample delivered",
        value: "1,042",
        note: "Illustrative",
        icon: PackageCheck,
        tone: "green",
      },
      {
        label: "Sample on-time rate",
        value: "91.4%",
        note: "Illustrative",
        icon: Clock3,
        tone: "peach",
      },
      {
        label: "Live tracking",
        value: "Not connected",
        note: "Integration needed",
        icon: ShieldCheck,
        tone: "lavender",
      },
    ],
    chartTitle: "Example fulfilment volume",
    chartSubtitle: "Illustrative monthly order events",
    chartValues: [34, 48, 42, 62, 56, 68, 63, 81, 75, 91, 87, 100],
    chartLabels: months,
    sideTitle: "Example delivery queue",
    sideRows: [
      {
        label: "PREVIEW-2081",
        detail: "Wuse · Abuja",
        value: "In transit",
        percent: 75,
      },
      {
        label: "PREVIEW-2074",
        detail: "Gwarinpa · Abuja",
        value: "Delivered",
        percent: 100,
      },
      {
        label: "PREVIEW-2062",
        detail: "Ikeja · Lagos",
        value: "Processing",
        percent: 25,
      },
    ],
    tableTitle: "Example delivery queue",
    columns: ["Reference", "Service area", "Progress", "Status"],
    rows: [
      ["PREVIEW-2081", "Wuse · Abuja", "3 of 4 steps", "In transit"],
      ["PREVIEW-2074", "Gwarinpa · Abuja", "4 of 4 steps", "Delivered"],
      ["PREVIEW-2062", "Ikeja · Lagos", "1 of 4 steps", "Processing"],
    ],
  },
};

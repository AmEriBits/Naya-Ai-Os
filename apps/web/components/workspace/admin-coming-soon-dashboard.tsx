import { Activity, BarChart3 } from "lucide-react";
import { adminPreviews } from "@/components/workspace/admin-coming-soon-data";
import type { AdminPreviewSection } from "@/components/workspace/admin-coming-soon-data";
import AdminPreviewTrendChart from "@/components/workspace/admin-preview-trend-chart";

export default function AdminComingSoonDashboard({
  section,
}: {
  section: AdminPreviewSection;
}) {
  const preview = adminPreviews[section];
  return (
    <div className="admin-preview-dashboard">
      <div className="admin-preview-notice">
        <span>
          <Activity size={17} />
        </span>
        <div>
          <strong>Illustrative preview · not live GoShop data</strong>
          <p>{preview.notice}</p>
        </div>
        <span className="admin-coming-soon-pill">Coming soon</span>
      </div>
      <div className="admin-preview-metrics">
        {preview.metrics.map(({ label, value, note, icon: Icon, tone }) => (
          <article className="admin-preview-metric" key={label}>
            <span className={`admin-preview-metric-icon ${tone}`}>
              <Icon size={20} />
            </span>
            <small>{label}</small>
            <strong>{value}</strong>
            <em>{note}</em>
          </article>
        ))}
      </div>
      <div className="admin-preview-grid">
        <section className="admin-preview-card admin-preview-chart-card">
          <div className="admin-preview-card-heading">
            <div>
              <span className="eyebrow">SAMPLE DATA</span>
              <h3>{preview.chartTitle}</h3>
              <p>{preview.chartSubtitle}</p>
            </div>
            <span className="preview-badge">Preview</span>
          </div>
          <AdminPreviewTrendChart
            values={preview.chartValues}
            labels={preview.chartLabels}
          />
        </section>
        <section className="admin-preview-card admin-preview-side-card">
          <div className="admin-preview-card-heading">
            <div>
              <h3>{preview.sideTitle}</h3>
              <p>Synthetic sample rows for this preview.</p>
            </div>
            <BarChart3 size={20} />
          </div>
          <div className="admin-preview-side-rows">
            {preview.sideRows.map((row) => (
              <article key={row.label}>
                <div>
                  <strong>{row.label}</strong>
                  <small>{row.detail}</small>
                </div>
                <b>{row.value}</b>
                {row.percent !== undefined && (
                  <span className="admin-preview-progress">
                    <i style={{ width: `${Math.min(row.percent, 100)}%` }} />
                  </span>
                )}
              </article>
            ))}
          </div>
          <small className="admin-preview-footnote">Preview values only</small>
        </section>
      </div>
      <section className="admin-preview-card admin-preview-table-card">
        <div className="admin-preview-card-heading">
          <div>
            <span className="eyebrow">SAMPLE DATA</span>
            <h3>{preview.tableTitle}</h3>
            <p>Synthetic sample rows for the dashboard preview.</p>
          </div>
          <span className="preview-badge">Preview</span>
        </div>
        <div className="admin-preview-table-wrap">
          <table>
            <thead>
              <tr>
                {preview.columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, index) => (
                <tr key={`${row[0]}-${index}`}>
                  {row.map((cell, cellIndex) => (
                    <td key={`${cell}-${cellIndex}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

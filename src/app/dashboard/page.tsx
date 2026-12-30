import Link from "next/link";
import Image from "next/image";
import { Icon } from "@/components/Icon";

const hearings = [
  { date: "30 Dec", weekday: "Wed", caseNo: "C.C. 198/2024", party: "Ramesh Yadav", court: "Civil Court", purpose: "Next Hearing", tone: "gold" },
  { date: "31 Dec", weekday: "Thu", caseNo: "S.C. 322/2025", party: "Neha Singh", court: "JMFC Court", purpose: "Arguments", tone: "blue" },
  { date: "02 Jan", weekday: "Sat", caseNo: "B.A. 41/2025", party: "Vijay Kumar", court: "Sessions Court", purpose: "Bail Hearing", tone: "green" },
  { date: "04 Jan", weekday: "Mon", caseNo: "O.S. 77/2024", party: "Pradeep Sharma", court: "Civil Court", purpose: "Final Hearing", tone: "purple" },
];

const updates = [
  { caseNo: "C.C. 112/2025", detail: "Hearing held on 26 Dec 2026", next: "02 Jan 2027" },
  { caseNo: "S.C. 245/2024", detail: "Arguments completed on 24 Dec 2026", next: "31 Dec 2026" },
  { caseNo: "M.C. 67/2025", detail: "Notice issued on 23 Dec 2026", next: "06 Jan 2027" },
];

const calendarDays = [
  { day: "27", muted: true }, { day: "28", muted: true }, { day: "29", active: true },
  { day: "30", mark: true }, { day: "31", mark: true }, { day: "1", muted: true },
  { day: "2", muted: true }, { day: "3", muted: true }, { day: "4", muted: true },
  { day: "5", muted: true }, { day: "6", muted: true }, { day: "7", muted: true },
  { day: "8", muted: true }, { day: "9", muted: true },
];

export default function DashboardPage() {
  return (
    <div id="overview">
          <section className="dashboard-hero" aria-label="Advocate Case Management System">
            <Image
              className="dashboard-hero-image"
              src="/legal-dashboard-banner.png"
              alt="Advocate Case Management System — manage clients, track cases, court hearings and next dates"
              width={1920}
              height={320}
              priority
              sizes="(max-width: 760px) calc(100vw - 26px), (max-width: 1280px) calc(100vw - 250px), 1540px"
            />
          </section>

          <section className="stats-grid" aria-label="Practice overview">
            <article className="stat-card stat-primary">
              <span className="stat-icon"><Icon name="folder" size={30} /></span>
              <span className="stat-copy"><small>Total cases</small><strong>128</strong><span className="stat-foot"><i /> 12 added this month</span></span>
              <span className="stat-watermark"><Icon name="folder" size={48} /></span>
            </article>
            <article className="stat-card">
              <span className="stat-icon"><Icon name="gavel" size={30} /></span>
              <span className="stat-copy"><small>Active cases</small><strong>92</strong><span className="stat-foot">Across 4 court types</span></span>
              <span className="stat-watermark"><Icon name="gavel" size={48} /></span>
            </article>
            <article className="stat-card stat-mint">
              <span className="stat-icon"><Icon name="calendar" size={30} /></span>
              <span className="stat-copy"><small>Today&apos;s hearings</small><strong>06</strong><span className="stat-foot">2 matters require prep</span></span>
              <span className="stat-watermark"><Icon name="calendar" size={48} /></span>
            </article>
            <article className="stat-card stat-lavender">
              <span className="stat-icon"><Icon name="clock" size={30} /></span>
              <span className="stat-copy"><small>Next 7 days</small><strong>18</strong><span className="stat-foot">Across 3 courts</span></span>
              <span className="stat-watermark"><Icon name="clock" size={48} /></span>
            </article>
            <article className="stat-card stat-peach" id="clients">
              <span className="stat-icon"><Icon name="users" size={30} /></span>
              <span className="stat-copy"><small>Total clients</small><strong>74</strong><span className="stat-foot">5 added this month</span></span>
              <span className="stat-watermark"><Icon name="users" size={48} /></span>
            </article>
          </section>

          <div className="dashboard-grid dashboard-grid-main">
            <section className="panel hearings-panel" id="cases">
              <div className="panel-heading">
                <div className="panel-title"><span className="panel-icon panel-icon-gold"><Icon name="gavel" size={19} /></span><div><h2>Today&apos;s Hearings</h2><p>Tuesday, 29 December</p></div></div>
                <a className="text-link" href="#hearings">View all <Icon name="arrow-right" size={15} /></a>
              </div>
              <div className="table-scroll">
                <table className="hearing-table">
                  <thead><tr><th>Case no.</th><th>Client / party</th><th>Case title</th><th>Court</th><th>Purpose</th></tr></thead>
                  <tbody>
                    <tr><td className="case-number">S.C. 245/2024</td><td>Rahul Verma</td><td>State vs Rahul Verma</td><td>JMFC Court</td><td><span className="tag tag-gold">Arguments</span></td></tr>
                    <tr><td className="case-number">C.C. 112/2025</td><td>Sita Devi</td><td>Sita Devi vs Ram Kumar</td><td>Civil Court</td><td><span className="tag tag-blue">Evidence</span></td></tr>
                    <tr><td className="case-number">M.C. 67/2025</td><td>Amit Singh</td><td>Amit Singh vs State</td><td>CJ (JD) Court</td><td><span className="tag tag-green">Hearing</span></td></tr>
                  </tbody>
                </table>
              </div>
              <div className="panel-foot"><span><span className="status-dot" /> 3 of 6 matters shown</span><a href="#hearings">Open hearing schedule <Icon name="chevron-right" size={14} /></a></div>
            </section>

            <section className="panel upcoming-panel" id="hearings">
              <div className="panel-heading">
                <div className="panel-title"><span className="panel-icon panel-icon-green"><Icon name="calendar" size={19} /></span><div><h2>Upcoming hearings</h2><p>Your next 7 days</p></div></div>
                <a className="text-link" href="#calendar">View all <Icon name="arrow-right" size={15} /></a>
              </div>
              <div className="upcoming-list">
                {hearings.map((hearing) => (
                  <article className="upcoming-item" key={hearing.caseNo}>
                    <span className="hearing-date"><strong>{hearing.date}</strong><small>{hearing.weekday}</small></span>
                    <span className="timeline-marker" />
                    <span className="upcoming-details"><strong>{hearing.caseNo} <span>— {hearing.party}</span></strong><small>{hearing.court}<i>·</i>{hearing.purpose}</small></span>
                    <span className={`timeline-line ${hearing.tone}`} />
                  </article>
                ))}
              </div>
            </section>
          </div>

          <div className="dashboard-grid dashboard-grid-lower">
            <section className="panel calendar-panel" id="calendar">
              <div className="panel-heading">
                <div className="panel-title"><span className="panel-icon panel-icon-green"><Icon name="calendar" size={19} /></span><h2>Hearing calendar</h2></div>
                <a className="icon-button calendar-next" href="#calendar" aria-label="Next month"><Icon name="chevron-right" size={17} /></a>
              </div>
              <div className="month-label"><a href="#calendar" aria-label="Previous month"><Icon name="chevron-right" size={16} /></a><strong>December 2026</strong><a href="#calendar" aria-label="Next month"><Icon name="chevron-right" size={16} /></a></div>
              <div className="calendar-grid" aria-label="December 2026 calendar">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => <span className="weekday" key={weekday}>{weekday}</span>)}
                {calendarDays.map((date, index) => <a key={`${date.day}-${index}`} className={`calendar-day${date.muted ? " muted" : ""}${date.active ? " active" : ""}${date.mark ? " has-event" : ""}`} href="#hearings">{date.day}{date.mark && <i />}</a>)}
              </div>
              <div className="calendar-legend"><span><i className="legend-dot" /> Hearing scheduled</span><a href="#hearings">Full calendar <Icon name="arrow-right" size={14} /></a></div>
            </section>

            <section className="panel updates-panel" id="updates">
              <div className="panel-heading">
                <div className="panel-title"><span className="panel-icon panel-icon-amber"><Icon name="document" size={19} /></span><div><h2>Recent case updates</h2><p>Latest activity across your matters</p></div></div>
                <a className="text-link" href="#cases">View all <Icon name="arrow-right" size={15} /></a>
              </div>
              <div className="updates-list">
                {updates.map((update) => (
                  <article className="update-row" key={update.caseNo}>
                    <span className="update-icon"><Icon name="document" size={17} /></span>
                    <strong className="update-case">{update.caseNo}</strong>
                    <span className="update-detail">{update.detail}</span>
                    <span className="next-date"><small>NEXT DATE</small><strong>{update.next}</strong></span>
                  </article>
                ))}
              </div>
            </section>

            <section className="panel quick-panel" id="quick-actions">
              <div className="panel-heading">
                <div className="panel-title"><span className="panel-icon panel-icon-amber"><Icon name="plus" size={20} /></span><h2>Quick actions</h2></div>
              </div>
              <div className="quick-actions">
                <Link href="/dashboard/cases" className="quick-action quick-action-primary"><Icon name="plus" size={19} /><span>New case</span></Link>
                <Link href="/dashboard/clients" className="quick-action"><Icon name="users" size={19} /><span>Add client</span></Link>
                <Link href="/dashboard/hearings" className="quick-action"><Icon name="calendar" size={19} /><span>Add hearing</span></Link>
                <Link href="/dashboard/cases" className="quick-action"><Icon name="folder" size={19} /><span>Case list</span></Link>
              </div>
              <div className="quick-note"><Icon name="shield" size={15} /><span>Organised work makes a stronger practice.</span></div>
            </section>
          </div>
    </div>
  );
}
